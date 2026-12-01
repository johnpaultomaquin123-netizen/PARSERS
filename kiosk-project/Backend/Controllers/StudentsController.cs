using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;

namespace Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class StudentsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private static readonly Regex SevenDigitIdRegex = new(@"^\d{7}$", RegexOptions.Compiled);

        public StudentsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/students/{schoolId}
        [HttpGet("{schoolId}")]
        public async Task<IActionResult> GetStudent(string schoolId)
        {
            var trimmedId = schoolId?.Trim() ?? string.Empty;

            if (!SevenDigitIdRegex.IsMatch(trimmedId))
            {
                return BadRequest(new { message = "School ID must be exactly 7 digits." });
            }

            var student = await _context.Students.FirstOrDefaultAsync(s => s.SchoolId == trimmedId);
            if (student == null)
            {
                return NotFound(new { message = "School ID not found." });
            }

            return Ok(student);
        }

        // POST: api/students/login
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] StudentDto dto)
        {
            var schoolId = dto.SchoolId?.Trim() ?? string.Empty;

            if (string.IsNullOrEmpty(schoolId))
            {
                return BadRequest(new { message = "Please enter your School ID." });
            }

            if (!SevenDigitIdRegex.IsMatch(schoolId))
            {
                return BadRequest(new { message = "School ID must be exactly 7 digits." });
            }

            var student = await _context.Students.FirstOrDefaultAsync(s => s.SchoolId == schoolId);
            if (student == null)
            {
                return Unauthorized(new { message = "School ID not found. Please register." });
            }

            return Ok(student);
        }

        // POST: api/students/register
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] StudentDto dto)
        {
            var schoolId = dto.SchoolId?.Trim() ?? string.Empty;
            var birthDate = dto.BirthDate?.Trim();

            if (string.IsNullOrEmpty(schoolId))
            {
                return BadRequest(new { message = "Please enter your School ID." });
            }

            if (!SevenDigitIdRegex.IsMatch(schoolId))
            {
                return BadRequest(new { message = "School ID must be exactly 7 digits." });
            }

            if (string.IsNullOrEmpty(birthDate))
            {
                return BadRequest(new { message = "Birth date is required." });
            }

            var existing = await _context.Students.AnyAsync(s => s.SchoolId == schoolId);
            if (existing)
            {
                return Conflict(new { message = "This School ID is already registered, can't register again. Please log in instead." });
            }

            var newStudent = new Student
            {
                SchoolId = schoolId,
                BirthDate = birthDate,
                WalletBalance = 0.00m,
                RewardPoints = 0
            };

            _context.Students.Add(newStudent);
            await _context.SaveChangesAsync();

            return Ok(newStudent);
        }
    }

    public class StudentDto
    {
        public string SchoolId { get; set; } = string.Empty;
        public string? BirthDate { get; set; }
    }
}