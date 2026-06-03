import json
import asyncio
from aiokafka import AIOKafkaConsumer
from ...application.saga import SagaOrchestrator

async def run_inventory_consumer(
    bootstrap: str,
    saga: SagaOrchestrator,
    logger,
    stop_event: asyncio.Event | None = None,
):
    consumer = AIOKafkaConsumer(
        "inventory.v1.reserved",
        "inventory.v1.reservation-failed",
        bootstrap_servers=bootstrap,
        group_id="order-service-saga-group",
        auto_offset_reset="earliest",
    )
    await consumer.start()
    try:
        async for msg in consumer:
            if stop_event and stop_event.is_set():
                break
            try:
                event = json.loads(msg.value.decode())
                data = event.get("data", {})
                etype = event.get("type") or msg.topic
                if "reserved" in etype:
                    await saga.handle_inventory_reserved(data)
                else:
                    await saga.handle_inventory_reservation_failed(data)
            except Exception as ex:
                logger.error(f"Error in inventory consumer: {ex}")
    finally:
        await consumer.stop()
