namespace Backend.Models
{
    public class WalletRequest
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public string SchoolId { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty; // "topup" or "withdraw"
        public decimal Amount { get; set; }
        public string Status { get; set; } = "pending"; // "pending", "approved", "rejected"
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? VerifiedAt { get; set; }
    }
}