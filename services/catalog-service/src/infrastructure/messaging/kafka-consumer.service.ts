import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Kafka, Consumer } from 'kafkajs';
import { HandleOrderCreatedUseCase, OrderCreatedEventData } from '../../application/use-cases/handle-order-created.use-case';

@Injectable()
export class KafkaConsumerService implements OnModuleInit, OnModuleDestroy {
  private consumer: Consumer;
  private readonly logger = new Logger(KafkaConsumerService.name);
  private readonly kafka = new Kafka({
    clientId: 'catalog-service-consumer',
    brokers: (process.env.KAFKA_BOOTSTRAP_SERVERS || 'kafka:9092').split(','),
  });

  constructor(private readonly handleOrderCreated: HandleOrderCreatedUseCase) {
    this.consumer = this.kafka.consumer({ groupId: 'catalog-service-group' });
  }

  async onModuleInit() {
    // Retry connect to be robust against compose ordering (kafka-init etc)
    for (let attempt = 1; attempt <= 12; attempt++) {
      try {
        await this.consumer.connect();
        await this.consumer.subscribe({ topic: 'order.v1.created', fromBeginning: false });
        await this.consumer.run({
          eachMessage: async ({ message }) => {
            try {
              const value = message.value?.toString();
              if (!value) return;

              const cloudEvent = JSON.parse(value);
              const data: OrderCreatedEventData = cloudEvent.data;

              this.logger.log(`Received order.v1.created for order ${data.orderId}`);

              await this.handleOrderCreated.execute(data);
            } catch (err) {
              this.logger.error('Error processing order event', err);
            }
          },
        });
        this.logger.log('Kafka consumer for order.v1.created started');
        return;
      } catch (err) {
        this.logger.warn(`Kafka consumer connect attempt ${attempt} failed: ${(err as Error).message}. Retrying...`);
        await new Promise(r => setTimeout(r, 2000));
      }
    }
    this.logger.error('Kafka consumer failed to start after retries');
  }

  async onModuleDestroy() {
    await this.consumer.disconnect();
  }
}
