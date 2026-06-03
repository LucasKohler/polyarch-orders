import { Inventory } from '../inventory/inventory.entity';

/**
 * Outbound port (interface) defined by domain.
 * Infrastructure will provide Mongo impl.
 */
export const INVENTORY_REPOSITORY = 'IInventoryRepository';

export interface IInventoryRepository {
  findByProductId(productId: string): Promise<Inventory | null>;
  save(inventory: Inventory): Promise<void>;
  // For demo: upsert etc.
}
