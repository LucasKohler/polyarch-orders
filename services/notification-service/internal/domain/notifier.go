package domain

import "context"

// INotifier is the outbound port for dispatching a notification (simulated).
// The impl will use Redis for idempotency check (event ID).
type INotifier interface {
	Send(ctx context.Context, event CloudEvent) error
}
