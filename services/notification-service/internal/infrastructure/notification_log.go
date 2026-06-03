package infrastructure

import (
	"context"
	"encoding/json"
	"time"

	"github.com/redis/go-redis/v9"
	"notification-service/internal/domain"
)

// NotificationLog stores recent notifications for the lab UI using Redis list.
type NotificationLog struct {
	client *redis.Client
	key    string
}

func NewNotificationLog(addr string) *NotificationLog {
	return &NotificationLog{
		client: redis.NewClient(&redis.Options{Addr: addr}),
		key:    "notifications:log",
	}
}

// Record stores a notification (keeps last 50).
func (l *NotificationLog) Record(ctx context.Context, evt domain.CloudEvent) error {
	data, _ := json.Marshal(map[string]interface{}{
		"id":        evt.ID,
		"type":      evt.Type,
		"source":    evt.Source,
		"time":      evt.Time,
		"data":      evt.Data,
		"received":  time.Now().UTC().Format(time.RFC3339),
	})

	// LPUSH + LTRIM to keep last 50
	pipe := l.client.Pipeline()
	pipe.LPush(ctx, l.key, data)
	pipe.LTrim(ctx, l.key, 0, 49)
	_, err := pipe.Exec(ctx)
	return err
}

// GetRecent returns the most recent notifications.
func (l *NotificationLog) GetRecent(ctx context.Context, limit int) ([]map[string]interface{}, error) {
	if limit <= 0 || limit > 50 {
		limit = 20
	}
	results, err := l.client.LRange(ctx, l.key, 0, int64(limit-1)).Result()
	if err != nil {
		return nil, err
	}

	var notifications []map[string]interface{}
	for _, r := range results {
		var n map[string]interface{}
		if err := json.Unmarshal([]byte(r), &n); err == nil {
			notifications = append(notifications, n)
		}
	}
	return notifications, nil
}
