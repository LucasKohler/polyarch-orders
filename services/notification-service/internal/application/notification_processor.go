package application

import (
	"context"
	"log"

	"notification-service/internal/domain"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
)

// NotificationProcessor handles any relevant event and "sends" notification (idempotent).
type NotificationProcessor struct {
	notifier domain.INotifier
}

func NewNotificationProcessor(n domain.INotifier) *NotificationProcessor {
	return &NotificationProcessor{notifier: n}
}

func (p *NotificationProcessor) Handle(ctx context.Context, evt domain.CloudEvent) error {
	// Create a span for observability (demo of manual instrumentation)
	tracer := otel.Tracer("notification-service")
	ctx, span := tracer.Start(ctx, "notification-processor.handle")
	defer span.End()

	span.SetAttributes(
		attribute.String("event.type", evt.Type),
		attribute.String("event.id", evt.ID),
		attribute.String("event.source", evt.Source),
	)

	// Idempotency is enforced in the infrastructure notifier (Redis check before send)
	if err := p.notifier.Send(ctx, evt); err != nil {
		log.Printf("notification failed for %s id=%s: %v", evt.Type, evt.ID, err)
		span.RecordError(err)
		return err
	}
	log.Printf("notification sent for event %s id=%s", evt.Type, evt.ID)
	return nil
}
