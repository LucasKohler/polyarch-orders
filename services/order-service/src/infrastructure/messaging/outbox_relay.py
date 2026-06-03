import asyncio
import json
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from aiokafka import AIOKafkaProducer
from ..persistence.models import OutboxModel

async def run_outbox_relay(
    session_factory,
    producer: AIOKafkaProducer,
    logger,
    interval: float = 2.0,
    stop_event: asyncio.Event | None = None,
):
    """Simple polling relay for Outbox -> Kafka (demo of the pattern)."""
    while stop_event is None or not stop_event.is_set():
        try:
            async with session_factory() as session:
                stmt = select(OutboxModel).where(OutboxModel.published == False).limit(20)
                result = await session.execute(stmt)
                pending = result.scalars().all()

                for entry in pending:
                    try:
                        await producer.send_and_wait(
                            entry.event_type, json.dumps(entry.payload).encode("utf-8")
                        )
                        await session.execute(
                            update(OutboxModel)
                            .where(OutboxModel.id == entry.id)
                            .values(published=True, published_at=__import__("datetime").datetime.utcnow())
                        )
                        await session.commit()
                        logger.info(f"Outbox relayed {entry.event_type} id={entry.id}")
                    except Exception as ex:
                        await session.execute(
                            update(OutboxModel).where(OutboxModel.id == entry.id).values(error=str(ex))
                        )
                        await session.commit()
        except Exception as ex:
            logger.error(f"Outbox relay error: {ex}")
        await asyncio.sleep(interval)
