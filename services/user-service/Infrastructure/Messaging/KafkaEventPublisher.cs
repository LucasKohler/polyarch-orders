using System.Text.Json;
using Microsoft.Extensions.Logging;
using UserService.Domain.Events;
using UserService.Domain.Ports;
using UserService.Infrastructure.Persistence;
using UserService.Infrastructure.Persistence.Entities;

namespace UserService.Infrastructure.Messaging;

/// <summary>
/// Adapter de IEventPublisher que implementa o lado "enqueue" do Transactional Outbox.
/// A publicação real para o Kafka é feita pelo OutboxRelay (background).
/// </summary>
public class KafkaEventPublisher : IEventPublisher
{
    private readonly UserDbContext _db;
    private readonly ILogger<KafkaEventPublisher> _logger;

    public KafkaEventPublisher(UserDbContext db, ILogger<KafkaEventPublisher> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task PublishAsync(string eventType, object data, string source = "user-service", CancellationToken ct = default)
    {
        var envelope = CloudEventEnvelope<object>.Create(eventType, source, data);
        var payload = JsonSerializer.Serialize(envelope, new JsonSerializerOptions { WriteIndented = false });

        var entry = new OutboxEntry
        {
            EventType = eventType,
            Source = source,
            Payload = payload,
            CreatedAt = DateTime.UtcNow
        };

        await _db.OutboxEntries.AddAsync(entry, ct);
        await _db.SaveChangesAsync(ct);

        var userId = data is System.Text.Json.JsonElement je && je.TryGetProperty("userId", out var uid) ? uid.ToString() :
                     data?.GetType().GetProperty("userId")?.GetValue(data)?.ToString() ?? "unknown";

        _logger.LogInformation("Evento enfileirado no Outbox: {EventType} id={EventId} userId={UserId}",
            eventType, envelope.Id, userId);
    }
}
