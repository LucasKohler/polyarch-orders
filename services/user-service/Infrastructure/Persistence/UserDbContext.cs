using Microsoft.EntityFrameworkCore;
using UserService.Domain.Entities;
using UserService.Infrastructure.Persistence.Entities;

namespace UserService.Infrastructure.Persistence;

/// <summary>
/// DbContext do serviço. Mapeia entidades de domínio + Outbox (padrão Transactional Outbox).
/// </summary>
public class UserDbContext : DbContext
{
    public DbSet<User> Users => Set<User>();
    public DbSet<OutboxEntry> OutboxEntries => Set<OutboxEntry>();

    public UserDbContext(DbContextOptions<UserDbContext> options) : base(options) { }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(b =>
        {
            b.ToTable("Users");
            b.HasKey(u => u.Id);
            b.Property(u => u.Email).IsRequired().HasMaxLength(256);
            b.HasIndex(u => u.Email).IsUnique();
            b.Property(u => u.FullName).IsRequired().HasMaxLength(200);
        });

        modelBuilder.Entity<OutboxEntry>(b =>
        {
            b.ToTable("Outbox");
            b.HasKey(o => o.Id);
            b.Property(o => o.EventType).IsRequired();
            b.Property(o => o.Source).IsRequired();
            b.Property(o => o.Payload).IsRequired();
            b.Property(o => o.CreatedAt).IsRequired();
            b.Property(o => o.PublishedAt);
            b.HasIndex(o => new { o.PublishedAt, o.CreatedAt });
        });
    }
}
