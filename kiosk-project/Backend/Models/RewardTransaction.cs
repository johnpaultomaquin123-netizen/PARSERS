namespace Backend.Models
{
    public class RewardTransaction
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public string SourceType { get; set; } = string.Empty; // "Registration", "Occasional", "Redemption"
        public string Title { get; set; } = string.Empty;
        public int PointsDelta { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}