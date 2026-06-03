// PolyArch Orders - MongoDB init for Catalog Service
// Creates collections for Inventory + Outbox (Transactional Outbox Pattern)
// Matches exactly the Mongoose schemas in src/infrastructure/persistence/*.schema.ts
// Includes demo seeds so stock view and order demo flow work immediately out of the box.
// Run automatically via /docker-entrypoint-initdb.d when mongo container starts fresh (empty volume).

db = db.getSiblingDB('catalog');

// Inventory collection (stock per product)
db.createCollection('inventory');
db.inventory.createIndex({ productId: 1 }, { unique: true, name: 'unique_productId' });

// Outbox collection (for reliable publishing of inventory.* events)
db.createCollection('outbox');
db.outbox.createIndex({ published: 1, createdAt: 1 }, { name: 'idx_published_createdAt_for_relay' });
db.outbox.createIndex({ eventType: 1 }, { name: 'idx_eventType' });

// Demo seeds for inventory (idempotent upsert style via update + upsert)
// These allow immediate testing of GET /inventory/stock and order creation flow.
const demoInventory = [
  { productId: 'prod-789', quantity: 50, reserved: 0 },
  { productId: 'prod-101', quantity: 30, reserved: 0 },
  { productId: 'prod-xyz', quantity: 100, reserved: 0 }
];

demoInventory.forEach(item => {
  db.inventory.updateOne(
    { productId: item.productId },
    { $setOnInsert: item },
    { upsert: true }
  );
});

print('Catalog Mongo init complete: inventory + outbox collections + indexes + demo seeds.');