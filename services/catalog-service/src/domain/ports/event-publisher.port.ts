/**
 * Outbound port for publishing domain events (will be implemented with Outbox + kafkajs).
 */
export const EVENT_PUBLISHER = 'IEventPublisher';

export interface IEventPublisher {
  publish(eventType: string, data: any, source?: string): Promise<void>;
}
