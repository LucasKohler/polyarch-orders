import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { IInventoryRepository } from '../../domain/ports/inventory.repository.port';
import { Inventory } from '../../domain/inventory/inventory.entity';
import { InventoryEntity, InventoryDocument } from './inventory.schema';

@Injectable()
export class MongoInventoryRepository implements IInventoryRepository {
  constructor(
    @InjectModel(InventoryEntity.name) private readonly model: Model<InventoryDocument>,
  ) {}

  async findByProductId(productId: string): Promise<Inventory | null> {
    const doc = await this.model.findOne({ productId }).lean().exec();
    if (!doc) return null;
    return new Inventory(doc.productId, doc.quantity, doc.reserved || 0, (doc as any).updatedAt || new Date());
  }

  async save(inventory: Inventory): Promise<void> {
    await this.model.updateOne(
      { productId: inventory.productId },
      {
        $set: {
          quantity: inventory.quantity,
          reserved: (inventory as any).reserved ?? 0,
        },
      },
      { upsert: true },
    ).exec();
  }
}
