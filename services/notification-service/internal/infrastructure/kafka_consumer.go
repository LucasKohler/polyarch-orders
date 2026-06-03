package infrastructure

import (
	"context"
	"encoding/json"
	"log"

	"github.com/segmentio/kafka-go"
	"notification-service/internal/application"
	"notification-service/internal/domain"
)

type KafkaConsumer struct {
	brokers []string
	proc    *application.NotificationProcessor
	reader  *kafka.Reader
}

func NewKafkaConsumer(brokers string, proc *application.NotificationProcessor) *KafkaConsumer {
	topics := []string{
		"user.v1.registered", "user.v1.updated",
		"inventory.v1.reserved", "inventory.v1.released", "inventory.v1.low-stock",
		"order.v1.created", "order.v1.confirmed", "order.v1.cancelled",
	}
	return &KafkaConsumer{
		brokers: []string{brokers},
		proc:    proc,
		reader: kafka.NewReader(kafka.ReaderConfig{
			Brokers:     []string{brokers},
			GroupID:     "notification-service-group",
			GroupTopics: topics, // multi-topic support (consumer group)
			MinBytes:    10e3,
			MaxBytes:    10e6,
		}),
	}
}

func (c *KafkaConsumer) Start(ctx context.Context) {
	log.Println("Notification Kafka consumer starting (listening to all relevant topics via consumer group)...")
	for {
		select {
		case <-ctx.Done():
			log.Println("Notification consumer stopping due to context cancellation")
			return
		default:
			msg, err := c.reader.ReadMessage(ctx)
			if err != nil {
				log.Printf("error reading kafka message: %v", err)
				continue
			}
			if err := c.ProcessMessage(msg); err != nil {
				log.Printf("error processing message: %v", err)
			}
		}
	}
}

func (c *KafkaConsumer) ProcessMessage(msg kafka.Message) error {
	var evt domain.CloudEvent
	if err := json.Unmarshal(msg.Value, &evt); err != nil {
		return err
	}
	return c.proc.Handle(context.Background(), evt)
}
