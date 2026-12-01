namespace Backend.Models
{
    public class StudentVoucher
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public int VoucherId { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public decimal DiscountAmount { get; set; }
        public decimal MinOrderAmount { get; set; }
        public decimal MaxDiscountAmount { get; set; }
        public int PointsCost { get; set; }
        public DateTime RedeemedAt { get; set; } = DateTime.UtcNow;
        public DateTime ExpiresAt { get; set; }
        public bool IsUsed { get; set; } = false;
        public DateTime? UsedAt { get; set; }
    }
}