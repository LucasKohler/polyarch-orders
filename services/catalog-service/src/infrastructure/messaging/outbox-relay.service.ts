import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OutboxEntity, OutboxDocument } from '../persistence/outbox.schema';
import { Kafka, Producer } from 'kafkajs';

@Injectable()
export class OutboxRelayService implements OnModuleInit, OnModuleDestroy {
  private producer: Producer;
  private readonly kafka: Kafka;
  private readonly logger = new Logger(OutboxRelayService.name);
  private interval: NodeJS.Timeout | null = null;

  constructor(
    @InjectModel(OutboxEntity.name) private readonly outboxModel: Model<OutboxDocument>,
  ) {
    this.kafka = new Kafka({
      clientId: 'catalog-service-outbox-relay',
      brokers: (process.env.KAFKA_BOOTSTRAP_SERVERS || 'kafka:9092').split(','),
    });
    this.producer = this.kafka.producer();
  }

  async onModuleInit() {
    // Retry connect for robustness in docker compose (topics/DB may lag slightly)
    for (let attempt = 1; attempt <= 12; attempt++) {
      try {
        await this.producer.connect();
        this.logger.log('OutboxRelay connected to Kafka');
        break;
      } catch (err) {
        this.logger.warn(`OutboxRelay connect attempt ${attempt} failed: ${(err as Error).message}`);
        await new Promise(r => setTimeout(r, 2000));
      }
    }

    // Poll every 2s for unpublished outbox entries (demo of the pattern)
    this.interval = setInterval(async () => {
      try {
        const pending = await this.outboxModel
          .find({ published: false })
          .sort({ createdAt: 1 })
          .limit(50)
          .exec();

        for (const entry of pending) {
          try {
            await this.producer.send({
              topic: entry.eventType,
              messages: [{ value: JSON.stringify(entry.payload) }],
            });

            entry.published = true;
            entry.publishedAt = new Date();
            await entry.save();

            this.logger.log(`Outbox published: ${entry.eventType} id=${entry._id}`);
          } catch (err) {
            entry.error = (err as Error).message;
            await entry.save();
            this.logger.error(`Failed to publish outbox ${entry._id}`, err);
          }
        }
      } catch (err) {
        this.logger.error('Error in outbox relay poll', err);
      }
    }, 2000);
  }

  async onModuleDestroy() {
    if (this.interval) clearInterval(this.interval);
    await this.producer.disconnect();
  }
}
