package infrastructure

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
	"notification-service/internal/domain"
)

// RedisNotifier implements domain.INotifier with idempotency via Redis SET NX.
// It also records successful notifications for the lab UI.
type RedisNotifier struct {
	client *redis.Client
	log    *NotificationLog
}

func NewRedisNotifier(addr string) *RedisNotifier {
	return &RedisNotifier{
		client: redis.NewClient(&redis.Options{Addr: addr}),
		log:    NewNotificationLog(addr),
	}
}

func (n *RedisNotifier) Send(ctx context.Context, evt domain.CloudEvent) error {
	// Idempotency key: event ID
	key := "notif:processed:" + evt.ID
	ok, err := n.client.SetNX(ctx, key, "1", 24*time.Hour).Result()
	if err != nil {
		return err
	}
	if !ok {
		return fmt.Errorf("duplicate event %s", evt.ID) // already processed
	}

	// Simulate dispatch (in real: email/SMS/push with template from redis or config)
	fmt.Printf("[NOTIFICATION] type=%s source=%s id=%s data=%+v\n", evt.Type, evt.Source, evt.ID, evt.Data)

	// Record for UI
	_ = n.log.Record(ctx, evt)

	return nil
}
