using Microsoft.EntityFrameworkCore;
using Backend.Models;

namespace Backend.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<Student> Students { get; set; }
        public DbSet<KioskItem> KioskItems { get; set; }
        public DbSet<RewardTransaction> RewardTransactions { get; set; }
        public DbSet<StudentVoucher> StudentVouchers { get; set; }
        public DbSet<Voucher> Vouchers { get; set; }
        public DbSet<WalletRequest> WalletRequests { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Student>()
                .HasIndex(s => s.SchoolId)
                .IsUnique();

            modelBuilder.Entity<RewardTransaction>()
                .HasOne<Student>()
                .WithMany()
                .HasForeignKey(t => t.StudentId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<StudentVoucher>()
                .HasOne<Student>()
                .WithMany()
                .HasForeignKey(v => v.StudentId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<WalletRequest>()
                .HasOne<Student>()
                .WithMany()
                .HasForeignKey(w => w.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}