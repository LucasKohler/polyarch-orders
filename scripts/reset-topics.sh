#!/bin/bash
# Utility script to delete and recreate PolyArch topics (useful during development/testing)

set -e

echo "⚠️  This will DELETE all PolyArch topics and recreate them."
read -p "Are you sure? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Aborted."
    exit 1
fi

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

echo "Deleting topics..."
for topic in "${TOPICS[@]}"; do
  docker compose exec -T kafka \
    kafka-topics.sh --bootstrap-server localhost:9092 --delete --topic "$topic" || true
done

echo "Recreating topics..."
for topic in "${TOPICS[@]}"; do
  docker compose exec -T kafka \
    kafka-topics.sh --bootstrap-server localhost:9092 --create --topic "$topic" --partitions 1 --replication-factor 1
done

echo "Done. Topics reset."
docker compose exec -T kafka kafka-topics.sh --bootstrap-server localhost:9092 --list
