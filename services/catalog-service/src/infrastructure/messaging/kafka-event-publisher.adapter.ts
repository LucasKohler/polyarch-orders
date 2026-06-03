import { Injectable } from '@nestjs/common';
import { IEventPublisher } from '../../domain/ports/event-publisher.port';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OutboxEntity, OutboxDocument } from '../persistence/outbox.schema';
import { createCloudEvent } from '../../domain/events/cloud-event';

@Injectable()
export class KafkaEventPublisherAdapter implements IEventPublisher {
  constructor(
    @InjectModel(OutboxEntity.name) private readonly outboxModel: Model<OutboxDocument>,
  ) {}

  async publish(eventType: string, data: any, source = 'catalog-service'): Promise<void> {
    const cloudEvent = createCloudEvent(eventType, source, data);

    // Transactional Outbox: write to Mongo outbox.
    // A background relay (OutboxRelay) will publish pending entries and mark them published.
    await this.outboxModel.create({
      eventType,
      source,
      payload: cloudEvent,
      published: false,
    });
  }
}
