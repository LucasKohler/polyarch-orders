namespace UserService.Infrastructure.Persistence.Entities;

/// <summary>
/// Entrada de Outbox para Transactional Outbox Pattern.
/// </summary>
public class OutboxEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string EventType { get; set; } = default!; // ex: "user.v1.registered"
    public string Source { get; set; } = default!;
    public string Payload { get; set; } = default!;   // JSON do CloudEvent (ou data + envelope)
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? PublishedAt { get; set; }
    public string? Error { get; set; }
}
