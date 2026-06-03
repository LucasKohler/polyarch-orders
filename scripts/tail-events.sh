#!/bin/bash
# Tail events from the PolyArch Kafka topics (useful for learning)

TOPICS=(
  "user.v1.registered"
  "user.v1.updated"
  "inventory.v1.reserved"
  "inventory.v1.released"
  "inventory.v1.low-stock"
  "order.v1.created"
  "order.v1.confirmed"
  "order.v1.cancelled"
)

echo "Tailing PolyArch events... (Ctrl+C to stop)"
echo "Topics: ${TOPICS[*]}"

docker compose exec kafka \
  kafka-console-consumer.sh \
  --bootstrap-server localhost:9092 \
  --topic "${TOPICS[*]}" \
  --from-beginning \
  --property print.key=true \
  --property print.timestamp=true
