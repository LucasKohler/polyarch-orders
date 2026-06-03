import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InventoryEntity, InventorySchema } from './infrastructure/persistence/inventory.schema';
import { OutboxEntity, OutboxSchema } from './infrastructure/persistence/outbox.schema';
import { MongoInventoryRepository } from './infrastructure/persistence/mongo-inventory.repository';
import { KafkaEventPublisherAdapter } from './infrastructure/messaging/kafka-event-publisher.adapter';
import { KafkaConsumerService } from './infrastructure/messaging/kafka-consumer.service';
import { OutboxRelayService } from './infrastructure/messaging/outbox-relay.service';
import { HandleOrderCreatedUseCase } from './application/use-cases/handle-order-created.use-case';
import { INVENTORY_REPOSITORY, type IInventoryRepository } from './domain/ports/inventory.repository.port';
import { EVENT_PUBLISHER, type IEventPublisher } from './domain/ports/event-publisher.port';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { InventoryController } from './presentation/http/inventory.controller';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://mongodb:27017/catalog'),
    MongooseModule.forFeature([
      { name: InventoryEntity.name, schema: InventorySchema },
      { name: OutboxEntity.name, schema: OutboxSchema },
    ]),
  ],
  controllers: [AppController, InventoryController],
  providers: [
    // Ports binding (domain contracts -> infra impls) using string tokens (interfaces are types only)
    { provide: INVENTORY_REPOSITORY, useClass: MongoInventoryRepository },
    { provide: EVENT_PUBLISHER, useClass: KafkaEventPublisherAdapter },

    // Use cases
    HandleOrderCreatedUseCase,

    // Kafka consumer (starts subscription to order.v1.created)
    KafkaConsumerService,

    // Outbox relay (polls unpublished outbox entries and publishes to Kafka)
    OutboxRelayService,

    // App service for root controller (health + hello)
    AppService,
  ],
})
export class AppModule {}
