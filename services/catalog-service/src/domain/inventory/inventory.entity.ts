/**
 * Pure domain entity - no framework, no DB decorators.
 * Represents product inventory/stock.
 */
export class Inventory {
  constructor(
    public readonly productId: string,
    public quantity: number,
    public readonly reserved: number = 0,
    public readonly updatedAt: Date = new Date(),
  ) {}

  reserve(qty: number): void {
    if (qty <= 0) throw new Error('Quantity must be positive');
    if (this.available < qty) throw new Error('Insufficient stock');
    this.quantity -= qty;
    // In real: this would be immutable or return new, but for simplicity mutate + track
  }

  release(qty: number): void {
    this.quantity += qty;
  }

  get available(): number {
    return this.quantity; // simplistic; real would be quantity - reserved etc.
  }

  static create(productId: string, initialStock: number): Inventory {
    return new Inventory(productId, initialStock);
  }
}
