using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;

namespace Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class WalletController : ControllerBase
    {
        private readonly AppDbContext _context;
        private static readonly Regex SevenDigitIdRegex = new(@"^\d{7}$", RegexOptions.Compiled);

        public WalletController(AppDbContext context)
        {
            _context = context;
        }

        // POST: api/wallet/requests
        // Creates a PENDING top-up or withdraw request; does NOT change WalletBalance yet
        [HttpPost("requests")]
        public async Task<IActionResult> CreateRequest([FromBody] CreateWalletRequestDto dto)
        {
            var schoolId = dto.SchoolId?.Trim() ?? string.Empty;
            var type = dto.Type?.Trim().ToLowerInvariant() ?? string.Empty;

            if (string.IsNullOrEmpty(schoolId) || !SevenDigitIdRegex.IsMatch(schoolId))
            {
                return BadRequest(new { message = "Valid 7-digit School ID is required." });
            }

            if (type != "topup" && type != "withdraw")
            {
                return BadRequest(new { message = "Type must be 'topup' or 'withdraw'." });
            }

            if (dto.Amount <= 0)
            {
                return BadRequest(new { message = "Amount must be greater than zero." });
            }

            var student = await _context.Students.FirstOrDefaultAsync(s => s.SchoolId == schoolId);
            if (student == null)
            {
                return NotFound(new { message = "Student not found." });
            }

            if (type == "withdraw" && dto.Amount > student.WalletBalance)
            {
                return BadRequest(new { message = "Withdrawal amount exceeds current verified balance." });
            }

            var request = new WalletRequest
            {
                StudentId = student.Id,
                SchoolId = student.SchoolId,
                Type = type,
                Amount = dto.Amount,
                Status = "pending",
                CreatedAt = DateTime.UtcNow
            };

            _context.WalletRequests.Add(request);
            await _context.SaveChangesAsync();

            return Ok(request);
        }

        // GET: api/wallet/requests?status=pending&schoolId=1234567
        [HttpGet("requests")]
        public async Task<IActionResult> GetRequests([FromQuery] string? status = null, [FromQuery] string? schoolId = null)
        {
            var query = _context.WalletRequests.AsQueryable();

            if (!string.IsNullOrWhiteSpace(status))
            {
                var normalizedStatus = status.Trim().ToLowerInvariant();
                query = query.Where(r => r.Status == normalizedStatus);
            }

            if (!string.IsNullOrWhiteSpace(schoolId))
            {
                var trimmedSchoolId = schoolId.Trim();
                query = query.Where(r => r.SchoolId == trimmedSchoolId);
            }

            var list = await query.OrderByDescending(r => r.CreatedAt).ToListAsync();
            return Ok(list);
        }

        // POST: api/wallet/requests/{id}/approve
        // Admin verifies & approves -> updates student's WalletBalance in DB
        [HttpPost("requests/{id:int}/approve")]
        public async Task<IActionResult> ApproveRequest(int id)
        {
            await using var tx = await _context.Database.BeginTransactionAsync();

            var request = await _context.WalletRequests.FirstOrDefaultAsync(r => r.Id == id);
            if (request == null)
            {
                return NotFound(new { message = "Wallet request not found." });
            }

            if (request.Status != "pending")
            {
                return BadRequest(new { message = $"Request is already '{request.Status}'." });
            }

            var student = await _context.Students.FirstOrDefaultAsync(s => s.Id == request.StudentId);
            if (student == null)
            {
                return NotFound(new { message = "Student not found." });
            }

            if (request.Type == "topup")
            {
                student.WalletBalance += request.Amount;
            }
            else if (request.Type == "withdraw")
            {
                if (request.Amount > student.WalletBalance)
                {
                    return BadRequest(new { message = "Insufficient student wallet balance for withdrawal." });
                }
                student.WalletBalance -= request.Amount;
            }

            request.Status = "approved";
            request.VerifiedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(new { request, walletBalance = student.WalletBalance });
        }

        // POST: api/wallet/requests/{id}/reject
        [HttpPost("requests/{id:int}/reject")]
        public async Task<IActionResult> RejectRequest(int id)
        {
            var request = await _context.WalletRequests.FirstOrDefaultAsync(r => r.Id == id);
            if (request == null)
            {
                return NotFound(new { message = "Wallet request not found." });
            }

            if (request.Status != "pending")
            {
                return BadRequest(new { message = $"Request is already '{request.Status}'." });
            }

            request.Status = "rejected";
            request.VerifiedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return Ok(request);
        }

        // POST: api/wallet/checkout
        // Deducts order total from student's verified WalletBalance and decrements KioskItem Stock
        [HttpPost("checkout")]
        public async Task<IActionResult> Checkout([FromBody] WalletCheckoutDto dto)
        {
            var schoolId = dto.SchoolId?.Trim() ?? string.Empty;

            if (string.IsNullOrEmpty(schoolId) || !SevenDigitIdRegex.IsMatch(schoolId))
            {
                return BadRequest(new { message = "Valid 7-digit School ID is required." });
            }

            if (dto.TotalPaid < 0)
            {
                return BadRequest(new { message = "Invalid checkout amount." });
            }

            await using var tx = await _context.Database.BeginTransactionAsync();

            var student = await _context.Students.FirstOrDefaultAsync(s => s.SchoolId == schoolId);
            if (student == null)
            {
                return NotFound(new { message = "Student not found." });
            }

            if (dto.TotalPaid > student.WalletBalance)
            {
                return BadRequest(new { message = "Insufficient wallet balance." });
            }

            var requestedItems = dto.Items ?? new List<CheckoutItemDto>();
            foreach (var entry in requestedItems)
            {
                if (entry.Quantity <= 0) continue;

                var kioskItem = await _context.KioskItems.FirstOrDefaultAsync(k => k.Id == entry.Id);
                if (kioskItem == null)
                {
                    return NotFound(new { message = $"Item #{entry.Id} not found in inventory." });
                }

                if (entry.Quantity > kioskItem.Stock)
                {
                    return BadRequest(new { message = $"Insufficient stock for '{kioskItem.Name}' (available: {kioskItem.Stock})." });
                }

                kioskItem.Stock -= entry.Quantity;
            }

            student.WalletBalance -= dto.TotalPaid;

            await _context.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(new { walletBalance = student.WalletBalance });
        }
    }

    public class CreateWalletRequestDto
    {
        public string SchoolId { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public decimal Amount { get; set; }
    }

    public class CheckoutItemDto
    {
        public int Id { get; set; }
        public int Quantity { get; set; }
    }

    public class WalletCheckoutDto
    {
        public string SchoolId { get; set; } = string.Empty;
        public decimal TotalPaid { get; set; }
        public List<CheckoutItemDto>? Items { get; set; }
    }
}