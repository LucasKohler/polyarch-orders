using System.Text;
using Confluent.Kafka;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using UserService.Infrastructure.Persistence;

namespace UserService.Infrastructure.Messaging;

/// <summary>
/// Relay de Outbox: background service que lê entradas pendentes e publica no Kafka.
/// Idempotente (marca PublishedAt).
/// Em produção real: usar transação distribuída ou exactly-once + dead letter, etc.
/// </summary>
public class OutboxRelay : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly IConfiguration _configuration;
    private readonly ILogger<OutboxRelay> _logger;
    private readonly string _bootstrapServers;

    public OutboxRelay(IServiceProvider serviceProvider, IConfiguration configuration, ILogger<OutboxRelay> logger)
    {
        _serviceProvider = serviceProvider;
        _configuration = configuration;
        _logger = logger;
        _bootstrapServers = configuration["Kafka:BootstrapServers"] ?? "kafka:9092";
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("OutboxRelay iniciado. Kafka={Bootstrap}", _bootstrapServers);

        var config = new ProducerConfig
        {
            BootstrapServers = _bootstrapServers,
            Acks = Acks.All,
            EnableIdempotence = true,
            MessageSendMaxRetries = 3
        };

        using var producer = new ProducerBuilder<Null, string>(config).Build();

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<UserDbContext>();

                var pending = await db.OutboxEntries
                    .Where(o => o.PublishedAt == null)
                    .OrderBy(o => o.CreatedAt)
                    .Take(50)
                    .ToListAsync(stoppingToken);

                foreach (var entry in pending)
                {
                    try
                    {
                        var topic = entry.EventType; // ex: "user.v1.registered" — já é o nome do tópico versionado

                        var result = await producer.ProduceAsync(topic, new Message<Null, string>
                        {
                            Value = entry.Payload
                        }, stoppingToken);

                        entry.PublishedAt = DateTime.UtcNow;
                        await db.SaveChangesAsync(stoppingToken);

                        _logger.LogInformation("Publicado no Kafka: topic={Topic} partition={Partition} offset={Offset} eventId={Id}",
                            topic, result.Partition, result.Offset, entry.Id);
                    }
                    catch (Exception ex)
                    {
                        entry.Error = ex.Message;
                        await db.SaveChangesAsync(stoppingToken);
                        _logger.LogError(ex, "Falha ao publicar outbox entry {Id}", entry.Id);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erro no loop do OutboxRelay");
            }

            await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
        }

        _logger.LogInformation("OutboxRelay finalizado.");
    }
}
