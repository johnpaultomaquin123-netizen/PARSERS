using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;

namespace Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class RewardsController : ControllerBase
    {
        private const int WelcomeBonusPoints = 70;
        private readonly AppDbContext _context;

        public RewardsController(AppDbContext context)
        {
            _context = context;
        }

        private async Task EnsureDefaultVouchersExistAsync()
        {
            if (await _context.Vouchers.AnyAsync())
            {
                return;
            }

            // Tiered voucher rules: higher value vouchers require a higher minimum order
            // and cap maximum discount based on the voucher's discount value.
            // Can be redeemed multiple times, but each redeemed voucher is single-use.
            _context.Vouchers.AddRange(
                new Voucher
                {
                    CodePrefix = "VCH20",
                    Title = "₱20 Off Order",
                    PointsCost = 50,
                    DiscountAmount = 20.00m,
                    MinOrderAmount = 50.00m,
                    MaxDiscountAmount = 20.00m,
                    ValidDays = 7,
                    IsOneTimePerStudent = false,
                    IsActive = true
                },
                new Voucher
                {
                    CodePrefix = "VCH50",
                    Title = "₱50 Off Order",
                    PointsCost = 110,
                    DiscountAmount = 50.00m,
                    MinOrderAmount = 150.00m,
                    MaxDiscountAmount = 50.00m,
                    ValidDays = 14,
                    IsOneTimePerStudent = false,
                    IsActive = true
                },
                new Voucher
                {
                    CodePrefix = "VCH100",
                    Title = "₱100 Off Order",
                    PointsCost = 200,
                    DiscountAmount = 100.00m,
                    MinOrderAmount = 300.00m,
                    MaxDiscountAmount = 100.00m,
                    ValidDays = 14,
                    IsOneTimePerStudent = false,
                    IsActive = true
                }
            );

            await _context.SaveChangesAsync();
        }

        // GET: api/rewards/{schoolId}
        [HttpGet("{schoolId}")]
        public async Task<IActionResult> GetRewardsSummary(string schoolId)
        {
            var trimmedId = (schoolId ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmedId))
            {
                return BadRequest(new { message = "School ID is required." });
            }

            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.SchoolId == trimmedId);

            if (student == null)
            {
                return NotFound(new { message = "Student not found." });
            }

            await EnsureDefaultVouchersExistAsync();

            var now = DateTime.UtcNow;

            var hasClaimedWelcomeBonus = await _context.RewardTransactions
                .AnyAsync(t => t.StudentId == student.Id && t.SourceType == "Registration");

            var allVouchers = await _context.Vouchers
                .Where(v => v.IsActive)
                .OrderBy(v => v.PointsCost)
                .ToListAsync();

            var availableVouchers = allVouchers.Select(v => new
            {
                v.Id,
                v.CodePrefix,
                v.Title,
                v.PointsCost,
                v.DiscountAmount,
                v.MinOrderAmount,
                v.MaxDiscountAmount,
                v.ValidDays,
                IsOneTimePerStudent = false,
                alreadyRedeemed = false
            });

            var activeVouchers = await _context.StudentVouchers
                .Where(sv => sv.StudentId == student.Id && !sv.IsUsed && sv.ExpiresAt > now)
                .OrderBy(sv => sv.ExpiresAt)
                .ToListAsync();

            var history = await _context.RewardTransactions
                .Where(t => t.StudentId == student.Id)
                .OrderByDescending(t => t.CreatedAt)
                .Take(20)
                .ToListAsync();

            return Ok(new
            {
                studentId = student.Id,
                schoolId = student.SchoolId,
                rewardPoints = student.RewardPoints,
                walletBalance = student.WalletBalance,
                canClaimWelcomeBonus = !hasClaimedWelcomeBonus,
                welcomeBonusPoints = WelcomeBonusPoints,
                availableVouchers,
                activeVouchers,
                history
            });
        }

        // POST: api/rewards/claim-welcome
        [HttpPost("claim-welcome")]
        public async Task<IActionResult> ClaimWelcomeBonus([FromBody] ClaimWelcomeDto dto)
        {
            var schoolId = (dto?.SchoolId ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(schoolId))
            {
                return BadRequest(new { message = "School ID is required." });
            }

            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.SchoolId == schoolId);

            if (student == null)
            {
                return NotFound(new { message = "Student not found." });
            }

            var alreadyClaimed = await _context.RewardTransactions
                .AnyAsync(t => t.StudentId == student.Id && t.SourceType == "Registration");

            if (alreadyClaimed)
            {
                return BadRequest(new { message = "Welcome bonus has already been claimed." });
            }

            var now = DateTime.UtcNow;
            student.RewardPoints += WelcomeBonusPoints;

            _context.RewardTransactions.Add(new RewardTransaction
            {
                StudentId = student.Id,
                SourceType = "Registration",
                Title = "First Registration Welcome Bonus",
                PointsDelta = WelcomeBonusPoints,
                CreatedAt = now
            });

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = $"Claimed {WelcomeBonusPoints} welcome points!",
                rewardPoints = student.RewardPoints
            });
        }

        // POST: api/rewards/claim-category
        [HttpPost("claim-category")]
        public async Task<IActionResult> ClaimCategoryReward([FromBody] ClaimCategoryRewardDto dto)
        {
            if (dto == null)
            {
                return BadRequest(new { message = "Invalid request payload." });
            }

            var schoolId = (dto.SchoolId ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(schoolId))
            {
                return BadRequest(new { message = "School ID is required." });
            }

            if (dto.Points <= 0)
            {
                return BadRequest(new { message = "Reward points must be greater than zero." });
            }

            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.SchoolId == schoolId);

            if (student == null)
            {
                return NotFound(new { message = "Student not found." });
            }

            var now = DateTime.UtcNow;
            var categoryName = string.IsNullOrWhiteSpace(dto.Category) ? "Item" : dto.Category.Trim();
            var itemWord = dto.Quantity == 1 ? "item" : "items";

            student.RewardPoints += dto.Points;

            var tx = new RewardTransaction
            {
                StudentId = student.Id,
                SourceType = "Purchase Reward",
                Title = dto.RatePercent > 0
                    ? $"{categoryName} Purchase Reward ({dto.Quantity} {itemWord} · {dto.RatePercent}%)"
                    : $"{categoryName} Purchase Reward ({dto.Quantity} {itemWord})",
                PointsDelta = dto.Points,
                CreatedAt = now
            };

            _context.RewardTransactions.Add(tx);
            await _context.SaveChangesAsync();

            var history = await _context.RewardTransactions
                .Where(t => t.StudentId == student.Id)
                .OrderByDescending(t => t.CreatedAt)
                .Take(20)
                .ToListAsync();

            return Ok(new
            {
                message = $"Claimed +{dto.Points} pts for {categoryName}!",
                rewardPoints = student.RewardPoints,
                transaction = tx,
                history
            });
        }

        // POST: api/rewards/redeem
        [HttpPost("redeem")]
        public async Task<IActionResult> RedeemVoucher([FromBody] RedeemVoucherDto dto)
        {
            if (dto == null)
            {
                return BadRequest(new { message = "Invalid request payload." });
            }

            var schoolId = (dto.SchoolId ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(schoolId))
            {
                return BadRequest(new { message = "School ID is required." });
            }

            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.SchoolId == schoolId);

            if (student == null)
            {
                return NotFound(new { message = "Student not found." });
            }

            await EnsureDefaultVouchersExistAsync();

            var voucherTemplate = await _context.Vouchers
                .FirstOrDefaultAsync(v => v.Id == dto.VoucherId && v.IsActive);

            if (voucherTemplate == null)
            {
                return NotFound(new { message = "Voucher not found or no longer active." });
            }

            if (student.RewardPoints < voucherTemplate.PointsCost)
            {
                return BadRequest(new
                {
                    message = $"Not enough points. You need {voucherTemplate.PointsCost} pts to redeem this voucher."
                });
            }

            var now = DateTime.UtcNow;
            student.RewardPoints -= voucherTemplate.PointsCost;

            var redeemedVoucher = new StudentVoucher
            {
                StudentId = student.Id,
                VoucherId = voucherTemplate.Id,
                Code = $"{voucherTemplate.CodePrefix}-{Random.Shared.Next(1000, 9999)}",
                Title = voucherTemplate.Title,
                DiscountAmount = voucherTemplate.DiscountAmount,
                MinOrderAmount = voucherTemplate.MinOrderAmount,
                MaxDiscountAmount = voucherTemplate.MaxDiscountAmount,
                PointsCost = voucherTemplate.PointsCost,
                RedeemedAt = now,
                ExpiresAt = now.AddDays(voucherTemplate.ValidDays),
                IsUsed = false
            };

            _context.StudentVouchers.Add(redeemedVoucher);
            _context.RewardTransactions.Add(new RewardTransaction
            {
                StudentId = student.Id,
                SourceType = "Redemption",
                Title = $"Redeemed {voucherTemplate.Title}",
                PointsDelta = -voucherTemplate.PointsCost,
                CreatedAt = now
            });

            await _context.SaveChangesAsync();

            return Ok(new
            {
                rewardPoints = student.RewardPoints,
                voucher = redeemedVoucher
            });
        }

        // POST: api/rewards/vouchers/use
        [HttpPost("vouchers/use")]
        public async Task<IActionResult> ConsumeVoucher([FromBody] UseVoucherDto dto)
        {
            if (dto == null || dto.VoucherId <= 0)
            {
                return BadRequest(new { message = "Invalid voucher ID." });
            }

            var voucher = await _context.StudentVouchers.FindAsync(dto.VoucherId);
            if (voucher == null)
            {
                return NotFound(new { message = "Voucher not found." });
            }

            if (voucher.IsUsed)
            {
                return BadRequest(new { message = "This voucher can only be used once and has already been used." });
            }

            if (voucher.ExpiresAt <= DateTime.UtcNow)
            {
                return BadRequest(new { message = "This voucher has expired." });
            }

            if (dto.OrderSubtotal < voucher.MinOrderAmount)
            {
                return BadRequest(new
                {
                    message = $"Minimum order of ₱{voucher.MinOrderAmount:0.00} is required to use {voucher.Title}."
                });
            }

            var effectiveDiscount = Math.Min(
                Math.Min(voucher.DiscountAmount, voucher.MaxDiscountAmount),
                dto.OrderSubtotal
            );

            voucher.IsUsed = true;
            voucher.UsedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Voucher applied.",
                appliedDiscount = effectiveDiscount,
                voucher
            });
        }
    }

    public class ClaimWelcomeDto
    {
        public string SchoolId { get; set; } = string.Empty;
    }

    public class ClaimCategoryRewardDto
    {
        public string SchoolId { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public int RatePercent { get; set; }
        public int Points { get; set; }
    }

    public class RedeemVoucherDto
    {
        public string SchoolId { get; set; } = string.Empty;
        public int VoucherId { get; set; }
    }

    public class UseVoucherDto
    {
        public int VoucherId { get; set; }
        public decimal OrderSubtotal { get; set; }
    }
}