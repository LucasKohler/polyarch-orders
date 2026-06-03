import json
from datetime import datetime
from typing import Any
from aiokafka import AIOKafkaProducer
from sqlalchemy.ext.asyncio import AsyncSession
from ...domain.ports import IEventPublisher
from ..persistence.models import OutboxModel

class KafkaEventPublisher(IEventPublisher):
    def __init__(self, producer: AIOKafkaProducer, session_factory):
        self.producer = producer
        self.session_factory = session_factory  # callable returning AsyncSession

    async def publish(self, event_type: str, data: dict, source: str = "order-service") -> None:
        cloud_event = {
            "specversion": "1.0",
            "type": event_type,
            "source": source,
            "id": __import__("uuid").uuid4().hex,
            "time": datetime.utcnow().isoformat() + "Z",
            "datacontenttype": "application/json",
            "data": data,
        }
        payload = json.dumps(cloud_event)

        # Write to outbox (transactional in real use case tx)
        async with self.session_factory() as session:
            ob = OutboxModel(event_type=event_type, source=source, payload=cloud_event)
            session.add(ob)
            await session.commit()

        # Best effort direct (relay will ensure)
        try:
            await self.producer.send_and_wait(event_type, payload.encode("utf-8"))
        except Exception:
            pass  # relay will retry
