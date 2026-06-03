using Microsoft.EntityFrameworkCore;
using UserService.Domain.Entities;
using UserService.Domain.Ports;

namespace UserService.Infrastructure.Persistence;

/// <summary>
/// Implementação do port IUserRepository usando EF Core + SQL Server.
/// </summary>
public class SqlUserRepository : IUserRepository
{
    private readonly UserDbContext _db;

    public SqlUserRepository(UserDbContext db)
    {
        _db = db;
    }

    public async Task<User?> GetByEmailAsync(string email, CancellationToken ct = default)
    {
        return await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email == email.ToLowerInvariant(), ct);
    }

    public async Task AddAsync(User user, CancellationToken ct = default)
    {
        await _db.Users.AddAsync(user, ct);
        await _db.SaveChangesAsync(ct);
    }
}
