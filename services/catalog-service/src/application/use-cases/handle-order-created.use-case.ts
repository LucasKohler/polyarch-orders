import { Inject, Injectable } from '@nestjs/common';
import { INVENTORY_REPOSITORY, type IInventoryRepository } from '../../domain/ports/inventory.repository.port';
import { EVENT_PUBLISHER, type IEventPublisher } from '../../domain/ports/event-publisher.port';
import { Inventory } from '../../domain/inventory/inventory.entity';

export interface OrderCreatedEventData {
  orderId: string;
  items: Array<{ productId: string; quantity: number }>;
  // other fields from order.v1.created
}

@Injectable()
export class HandleOrderCreatedUseCase {
  constructor(
    @Inject(INVENTORY_REPOSITORY) private readonly inventoryRepo: IInventoryRepository,
    @Inject(EVENT_PUBLISHER) private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(eventData: OrderCreatedEventData): Promise<void> {
    for (const item of eventData.items) {
      let inv = await this.inventoryRepo.findByProductId(item.productId);
      if (!inv) {
        // Seed minimal stock for lab/demo
        inv = Inventory.create(item.productId, 100);
      }

      try {
        inv.reserve(item.quantity);
        await this.inventoryRepo.save(inv);

        const eventPayload = {
          orderId: eventData.orderId,
          productId: item.productId,
          quantity: item.quantity,
          reservedAt: new Date().toISOString(),
        };

        // Publish via outbox adapter (type matches EVENT-CATALOG)
        await this.eventPublisher.publish(
          'inventory.v1.reserved',
          eventPayload,
          'catalog-service',
        );
      } catch (err) {
        // On failure, publish reservation-failed (for saga compensation in Order)
        await this.eventPublisher.publish(
          'inventory.v1.reservation-failed',
          {
            orderId: eventData.orderId,
            productId: item.productId,
            reason: (err as Error).message,
          },
          'catalog-service',
        );
      }
    }
  }
}
