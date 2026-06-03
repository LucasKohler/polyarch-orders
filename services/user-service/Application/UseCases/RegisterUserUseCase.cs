using UserService.Domain.Entities;
using UserService.Domain.Ports;

namespace UserService.Application.UseCases;

/// <summary>
/// Caso de uso de registro de usuário.
/// Demonstra: transação + escrita no Outbox (via publisher) + evento user.v1.registered.
/// </summary>
public class RegisterUserUseCase
{
    private readonly IUserRepository _userRepository;
    private readonly IEventPublisher _eventPublisher;

    public RegisterUserUseCase(IUserRepository userRepository, IEventPublisher eventPublisher)
    {
        _userRepository = userRepository;
        _eventPublisher = eventPublisher;
    }

    public record Input(string Email, string FullName);
    public record Output(Guid UserId, string Email);

    public async Task<Output> ExecuteAsync(Input input, CancellationToken ct = default)
    {
        // Idempotência simples por e-mail (domínio)
        var existing = await _userRepository.GetByEmailAsync(input.Email, ct);
        if (existing is not null)
        {
            return new Output(existing.Id, existing.Email);
        }

        var user = new User(input.Email, input.FullName);

        // A implementação do repositório + publisher deve garantir que o evento
        // seja escrito no Outbox na MESMA transação (Transactional Outbox Pattern).
        await _userRepository.AddAsync(user, ct);

        var eventData = new
        {
            userId = user.Id,
            email = user.Email,
            fullName = user.FullName,
            registeredAt = user.CreatedAt
        };

        // type = tópico versionado conforme EVENT-CATALOG.md
        await _eventPublisher.PublishAsync(
            eventType: "user.v1.registered",
            data: eventData,
            source: "user-service",
            ct: ct);

        return new Output(user.Id, user.Email);
    }
}
