namespace UserService.Domain.Entities;

/// <summary>
/// Aggregate root de usuário (domínio puro - sem dependência de EF, HTTP ou Kafka).
/// </summary>
public class User
{
    public Guid Id { get; private set; }
    public string Email { get; private set; } = default!;
    public string FullName { get; private set; } = default!;
    public DateTime CreatedAt { get; private set; }

    private User() { } // EF

    public User(string email, string fullName)
    {
        if (string.IsNullOrWhiteSpace(email)) throw new ArgumentException("Email obrigatório");
        if (string.IsNullOrWhiteSpace(fullName)) throw new ArgumentException("Nome obrigatório");

        Id = Guid.NewGuid();
        Email = email.Trim().ToLowerInvariant();
        FullName = fullName.Trim();
        CreatedAt = DateTime.UtcNow;
    }

    // Para EF quando usa private ctor + propriedades não-nullable
    public static User CreateForEf(string email, string fullName, Guid id, DateTime createdAt)
    {
        var u = new User(email, fullName);
        u.Id = id;
        u.CreatedAt = createdAt;
        return u;
    }
}
