import { Controller, Get, Param } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { InventoryEntity } from '../../infrastructure/persistence/inventory.schema';

@Controller('inventory')
export class InventoryController {
  constructor(
    @InjectModel(InventoryEntity.name) private readonly invModel: Model<InventoryEntity>,
  ) {}

  @Get('stock/:productId')
  async getStock(@Param('productId') productId: string) {
    const doc = await this.invModel.findOne({ productId }).lean();
    return doc || { productId, quantity: 0, message: 'Not found - demo seed on order event' };
  }

  @Get('health')
  health() {
    return { status: 'healthy', service: 'catalog-service', time: new Date().toISOString() };
  }
}
