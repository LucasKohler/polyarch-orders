-- PolyArch Orders - PostgreSQL init for Order Service
-- Creates tables for Orders (domain) + Outbox (Transactional Outbox Pattern)
-- Matches exactly the SQLAlchemy models in src/infrastructure/persistence/models.py
-- Run automatically via docker-entrypoint-initdb.d when postgres container starts fresh

-- Enable extensions if needed (for uuid in future, but we use text to match Python str uuid)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    items JSONB NOT NULL,                    -- list of { "productId": "...", "quantity": N }
    status VARCHAR(50) NOT NULL DEFAULT 'created',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for Order Service / Saga queries
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

-- Outbox table (for reliable event publishing - Transactional Outbox Pattern)
CREATE TABLE IF NOT EXISTS outbox (
    id VARCHAR(36) PRIMARY KEY,
    event_type VARCHAR(100) NOT NULL,        -- e.g. "order.v1.created"
    source VARCHAR(100) NOT NULL,            -- "order-service"
    payload JSONB NOT NULL,                  -- full CloudEvent envelope {specversion, type, source, id, time, datacontenttype, data}
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at TIMESTAMPTZ,
    error TEXT
);

-- Indexes for Outbox relay (polling unpublished events efficiently)
CREATE INDEX IF NOT EXISTS idx_outbox_published_created ON outbox(published, created_at);
CREATE INDEX IF NOT EXISTS idx_outbox_event_type ON outbox(event_type);

-- Optional: comment for future migration to proper versioning
COMMENT ON TABLE orders IS 'Domain orders. Managed via SQLAlchemy models in app code. Init script for docker reproducibility.';
COMMENT ON TABLE outbox IS 'Transactional Outbox for reliable Kafka publishing. App writes here in same tx as domain change. Relay reads unpublished rows.';

-- No seed data here (orders created dynamically). Inventory seeds are in Mongo init for Catalog demo flow.