import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { InventoryEntity } from './infrastructure/persistence/inventory.schema';
import { Model } from 'mongoose';

// OpenTelemetry for distributed tracing (lab)
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-grpc';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: 'catalog-service',
  }),
  traceExporter: new OTLPTraceExporter({
    url: 'http://jaeger:4317',
  }),
  instrumentations: [getNodeAutoInstrumentations({
    '@opentelemetry/instrumentation-fs': { enabled: false },
  })],
});
sdk.start();

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Demo seeding (idempotent).
  // In docker-compose, this is primarily handled by scripts/init-mongo.js (runs on fresh volume).
  // The code below remains as a safe fallback when running the service outside compose.
  const inventoryModel = app.get<Model<InventoryEntity>>(getModelToken(InventoryEntity.name));
  const demoProducts = [
    { productId: 'prod-789', quantity: 50 },
    { productId: 'prod-101', quantity: 30 },
    { productId: 'prod-xyz', quantity: 100 },
  ];

  for (const p of demoProducts) {
    await inventoryModel.updateOne(
      { productId: p.productId },
      { $setOnInsert: p },
      { upsert: true },
    );
  }
  console.log('Catalog demo inventory seeded (if not present)');

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(process.env.PORT ?? 3000);
  console.log(`Catalog Service (NestJS hexagonal skeleton) listening on port ${process.env.PORT ?? 3000}`);
}
bootstrap();
