package main

import (
	"context"
	"log"
	"os"
	"os/signal"
	"syscall"
	"time"

	"notification-service/internal/application"
	"notification-service/internal/infrastructure"
	"notification-service/internal/presentation"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
	"go.opentelemetry.io/otel/sdk/resource"
	"go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.24.0"
)

func main() {
	kafkaBrokers := getEnv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
	redisAddr := getEnv("REDIS_URL", "redis:6379")
	port := getEnv("PORT", "8080")

	// Setup OpenTelemetry tracing
	setupTracing()
	defer func() {
		// In real would shutdown provider
	}()

	redisNotifier := infrastructure.NewRedisNotifier(redisAddr)
	proc := application.NewNotificationProcessor(redisNotifier)
	consumer := infrastructure.NewKafkaConsumer(kafkaBrokers, proc)

	notifLog := infrastructure.NewNotificationLog(redisAddr)
	srv := presentation.NewServer(proc, notifLog)

	// Start consumer in background (demo)
	// Small delay + the internal retry in consumer.Start makes it robust to kafka-init timing
	go func() {
		time.Sleep(2 * time.Second)
		consumer.Start(context.Background())
	}()

	// Graceful shutdown
	go func() {
		sig := make(chan os.Signal, 1)
		signal.Notify(sig, syscall.SIGINT, syscall.SIGTERM)
		<-sig
		log.Println("Shutting down notification service...")
		time.Sleep(1 * time.Second)
		os.Exit(0)
	}()

	if err := srv.Start(":" + port); err != nil {
		log.Fatal(err)
	}
}

func getEnv(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

func setupTracing() {
	ctx := context.Background()

	exporter, err := otlptracegrpc.New(ctx,
		otlptracegrpc.WithEndpoint("jaeger:4317"),
		otlptracegrpc.WithInsecure(),
	)
	if err != nil {
		log.Printf("Failed to create OTLP exporter: %v", err)
		return
	}

	res, err := resource.New(ctx,
		resource.WithAttributes(
			semconv.ServiceName("notification-service"),
		),
	)
	if err != nil {
		log.Printf("Failed to create resource: %v", err)
		return
	}

	tp := trace.NewTracerProvider(
		trace.WithBatcher(exporter),
		trace.WithResource(res),
	)
	otel.SetTracerProvider(tp)
}
