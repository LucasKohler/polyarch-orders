namespace UserService.Domain.Events;

/// <summary>
/// Envelope mínimo compatível com CloudEvents 1.0 (specversion, type, source, id, time, datacontenttype, data).
/// Usado para todos os eventos do laboratório (ver EVENT-CATALOG.md).
/// </summary>
public record CloudEventEnvelope<T>(
    string SpecVersion,
    string Type,
    string Source,
    string Id,
    DateTimeOffset Time,
    string DataContentType,
    T Data
)
{
    public static CloudEventEnvelope<T> Create(string type, string source, T data) =>
        new(
            SpecVersion: "1.0",
            Type: type,
            Source: source,
            Id: Guid.NewGuid().ToString(),
            Time: DateTimeOffset.UtcNow,
            DataContentType: "application/json",
            Data: data
        );
}
