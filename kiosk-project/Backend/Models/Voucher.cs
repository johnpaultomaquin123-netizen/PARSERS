namespace Backend.Models
{
    public class Voucher
    {
        public int Id { get; set; }
        public string CodePrefix { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public int PointsCost { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal MinOrderAmount { get; set; }
        public decimal MaxDiscountAmount { get; set; }
        public int ValidDays { get; set; } = 7;
        public bool IsOneTimePerStudent { get; set; } = false;
        public bool IsActive { get; set; } = true;
    }
}