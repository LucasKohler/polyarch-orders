import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type InventoryDocument = InventoryEntity & Document;

@Schema({ collection: 'inventory', timestamps: true })
export class InventoryEntity {
  @Prop({ required: true, unique: true })
  productId: string;

  @Prop({ required: true, default: 0 })
  quantity: number;

  @Prop({ default: 0 })
  reserved: number;
}

export const InventorySchema = SchemaFactory.createForClass(InventoryEntity);
