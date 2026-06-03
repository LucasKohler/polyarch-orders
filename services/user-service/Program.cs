using Microsoft.EntityFrameworkCore;
using OpenTelemetry.Trace;
using System.Threading;
using UserService.Application.UseCases;
using UserService.Domain.Ports;
using UserService.Infrastructure.Messaging;
using UserService.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

// ============================================================
// Configuration (environment first — docker-compose friendly)
// ============================================================
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration["ConnectionStrings:DefaultConnection"]
    ?? "Server=localhost,1433;Database=UserDb;User Id=sa;Password=YourStrong@Passw0rd123!;TrustServerCertificate=True;Encrypt=False";

var kafkaBootstrap = builder.Configuration["Kafka:BootstrapServers"] ?? "localhost:9092";

// ============================================================
// Services (Composition Root — toda a fiação hexagonal aqui)
// ============================================================
builder.Services.AddOpenApi();
builder.Services.AddControllers();

// EF Core + SQL Server
builder.Services.AddDbContext<UserDbContext>(options =>
    options.UseSqlServer(connectionString));

// Domínio → Ports (interfaces puras)
builder.Services.AddScoped<IUserRepository, SqlUserRepository>();
builder.Services.AddScoped<IEventPublisher, KafkaEventPublisher>();

// Application (use cases)
builder.Services.AddScoped<RegisterUserUseCase>();

// Background relay do Outbox (publica no Kafka de verdade)
builder.Services.AddHostedService<OutboxRelay>();

// Kafka config (disponível para o publisher via IConfiguration)
builder.Services.Configure<Confluent.Kafka.ProducerConfig>(cfg =>
{
    cfg.BootstrapServers = kafkaBootstrap;
});

builder.Services.AddHealthChecks();

// OpenTelemetry for distributed tracing (lab)
builder.Services.AddOpenTelemetry()
    .WithTracing(tracing =>
    {
        tracing
            .AddAspNetCoreInstrumentation()
            .AddEntityFrameworkCoreInstrumentation()
            .AddOtlpExporter(options =>
            {
                options.Endpoint = new Uri("http://jaeger:4317");
            });
    });

var app = builder.Build();

// ============================================================
// Pipeline
// ============================================================
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.MapControllers();

// Health endpoint simples (usado no compose healthcheck)
app.MapHealthChecks("/health");

// Schemas are primarily initialized by scripts/init-sqlserver.* (via one-shot init container in docker-compose).
// EnsureCreated here is a fallback for dev / running the service outside of compose.
// Wrapped with retries for docker compose timing (init job + sqlserver may still be stabilizing).
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<UserDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    var success = false;
    for (int attempt = 1; attempt <= 10; attempt++)
    {
        try
        {
            db.Database.EnsureCreated();
            success = true;
            break;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Attempt {Attempt} EnsureCreated failed (waiting for SQL init)", attempt);
            Thread.Sleep(3000);
        }
    }
    if (!success)
    {
        logger.LogError("Could not EnsureCreated after retries; relying on init container schema.");
    }
}

app.Run();
