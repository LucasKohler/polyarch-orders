import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type OutboxDocument = OutboxEntity & Document;

@Schema({ collection: 'outbox', timestamps: true })
export class OutboxEntity {
  @Prop({ required: true })
  eventType: string;

  @Prop({ required: true })
  source: string;

  @Prop({ type: Object, required: true })
  payload: Record<string, any>;  // the CloudEvent JSON

  @Prop({ default: false })
  published: boolean;

  @Prop()
  publishedAt?: Date;

  @Prop()
  error?: string;
}

export const OutboxSchema = SchemaFactory.createForClass(OutboxEntity);
