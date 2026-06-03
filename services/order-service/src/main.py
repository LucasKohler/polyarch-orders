from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager
from typing import AsyncGenerator, List
from fastapi import FastAPI, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

# Request models for the API (used by the lifespan-wired create endpoint; also exposed via router for /orders prefix)
class OrderItemIn(BaseModel):
    productId: str
    quantity: int

class CreateOrderIn(BaseModel):
    userId: str
    items: List[OrderItemIn]
from aiokafka import AIOKafkaProducer

# OpenTelemetry setup for distributed tracing (lab)
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.instrumentation.sqlalchemy import SQLAlchemyInstrumentor
from opentelemetry.sdk.resources import Resource, SERVICE_NAME

from .domain.ports import IOrderRepository, IEventPublisher
from .infrastructure.persistence.sql_order_repository import SqlOrderRepository
from .infrastructure.messaging.kafka_publisher import KafkaEventPublisher
from .infrastructure.messaging.outbox_relay import run_outbox_relay
from .infrastructure.messaging.inventory_consumer import run_inventory_consumer
from .application.create_order import CreateOrderUseCase, CreateOrderInput
from .application.saga import SagaOrchestrator
from .presentation.orders_router import router as orders_router
from .infrastructure.persistence.models import OrderModel

# Configure OpenTelemetry
resource = Resource(attributes={
    SERVICE_NAME: "order-service",
})
provider = TracerProvider(resource=resource)
processor = BatchSpanProcessor(OTLPSpanExporter(endpoint="http://jaeger:4317", insecure=True))
provider.add_span_processor(processor)
trace.set_tracer_provider(provider)

tracer = trace.get_tracer(__name__)

# Config
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://polyarch:polyarchpass@postgres:5432/orders")
KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")

# Global singletons wired in lifespan
engine = create_async_engine(DATABASE_URL, echo=False)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)
producer: AIOKafkaProducer | None = None
relay_task: asyncio.Task | None = None
consumer_task: asyncio.Task | None = None
stop_event = asyncio.Event()

@asynccontextmanager
async def lifespan(app: FastAPI):
    global producer, relay_task, consumer_task
    # DB
    # Schemas are managed by init scripts in docker-compose (scripts/init-*.sql / .js) for reproducibility.
    # create_all is a dev fallback / convenience when running outside compose.
    async with engine.begin() as conn:
        from .infrastructure.persistence.models import Base
        await conn.run_sync(Base.metadata.create_all)

    # Kafka producer with retry (robust to compose startup ordering)
    producer = AIOKafkaProducer(bootstrap_servers=KAFKA_BOOTSTRAP)
    for attempt in range(1, 15):
        try:
            await producer.start()
            break
        except Exception as ex:
            logger = __import__("logging").getLogger("order")
            logger.warning(f"Kafka producer start attempt {attempt} failed: {ex}. Retrying in 2s...")
            await asyncio.sleep(2)
    else:
        raise RuntimeError("Failed to start Kafka producer after retries")

    # Real publisher (writes outbox + best-effort send)
    # Must be regular def returning session (async context manager), not async def (which would return coroutine)
    def _session_factory() -> AsyncSession:
        return SessionLocal()

    publisher: IEventPublisher = KafkaEventPublisher(producer, _session_factory)

    # Repo factory
    async def get_repo() -> IOrderRepository:
        return SqlOrderRepository(SessionLocal())

    # Saga
    saga = SagaOrchestrator(await get_repo(), publisher)

    # Use case for create (injected into routes via closure)
    create_uc = CreateOrderUseCase(await get_repo(), publisher)

    # Start relay (outbox -> kafka)
    relay_task = asyncio.create_task(
        run_outbox_relay(_session_factory, producer, app.logger if hasattr(app, "logger") else __import__("logging").getLogger("order"), stop_event=stop_event)
    )

    # Start inventory consumer (drives saga)
    consumer_task = asyncio.create_task(
        run_inventory_consumer(KAFKA_BOOTSTRAP, saga, __import__("logging").getLogger("order"), stop_event=stop_event)
    )

    # Attach to app state for Depends
    app.state.create_uc = create_uc
    app.state.session_factory = _session_factory

    # Reliable order getter using direct session (avoid closure over local get_repo inside lifespan)
    async def get_order_by_id(order_id: str):
        async with SessionLocal() as session:
            repo = SqlOrderRepository(session)
            return await repo.get_by_id(order_id)

    app.state.get_order = get_order_by_id

    yield

    # Shutdown
    stop_event.set()
    if relay_task:
        await relay_task
    if consumer_task:
        await consumer_task
    if producer:
        await producer.stop()
    await engine.dispose()

app = FastAPI(title="Order Service (Saga Orchestrator)", lifespan=lifespan)

# Instrument FastAPI and SQLAlchemy for tracing
# Note: SQLAlchemy async engine requires .sync_engine for current OTEL instrumentation
FastAPIInstrumentor.instrument_app(app)
SQLAlchemyInstrumentor().instrument(
    engine=getattr(engine, 'sync_engine', engine)
)

# Mount routes (the router uses app.state for real deps)
@app.post("/orders")
async def create_order_endpoint(payload: "CreateOrderIn"):
    with tracer.start_as_current_span("create-order-endpoint") as span:
        span.set_attribute("user.id", payload.userId)
        uc: CreateOrderUseCase = app.state.create_uc
        result = await uc.execute(CreateOrderInput(user_id=payload.userId, items=[{"productId": i.productId, "quantity": i.quantity} for i in payload.items]))
        span.set_attribute("order.id", result.order_id if hasattr(result, 'order_id') else "unknown")
        return result

@app.get("/orders/{order_id}")
async def get_order(order_id: str):
    getter = app.state.get_order
    order = await getter(order_id)
    if not order:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Order not found")
    return {
        "order_id": order.id,
        "user_id": order.user_id,
        "status": order.status.value,
        "items": [{"productId": i.product_id, "quantity": i.quantity} for i in order.items],
        "created_at": order.created_at.isoformat(),
        "updated_at": order.updated_at.isoformat(),
    }

app.include_router(orders_router)  # health etc, the create above overrides for wiring

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "order-service (saga)"}

@app.get("/orders")
async def list_orders(limit: int = 5):
    """List recent orders for the 'listar pedidos' feature."""
    async with SessionLocal() as session:
        from sqlalchemy import select, desc
        stmt = select(OrderModel).order_by(desc(OrderModel.created_at)).limit(limit)
        result = await session.execute(stmt)
        orders = result.scalars().all()
        return [
            {
                "order_id": o.id,
                "user_id": o.user_id,
                "status": o.status,
                "items": o.items,
                "created_at": o.created_at.isoformat() if o.created_at else None,
                "updated_at": o.updated_at.isoformat() if o.updated_at else None,
            }
            for o in orders
        ]
