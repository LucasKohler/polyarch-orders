using UserService.Domain.Entities;

namespace UserService.Domain.Ports;

/// <summary>
/// Port de saída (outbound) — contrato do domínio para persistência de usuários.
/// </summary>
public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task AddAsync(User user, CancellationToken ct = default);
}
