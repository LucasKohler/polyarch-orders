namespace UserService.Domain.Ports;

/// <summary>
/// Port de saída para publicação de eventos de domínio (via Outbox na implementação).
/// O domínio não sabe de Kafka ou CloudEvents — só que algo será publicado.
/// </summary>
public interface IEventPublisher
{
    /// <summary>
    /// Publica um evento (a implementação concreta deve envolver Outbox + CloudEvent).
    /// </summary>
    Task PublishAsync(string eventType, object data, string source = "user-service", CancellationToken ct = default);
}
