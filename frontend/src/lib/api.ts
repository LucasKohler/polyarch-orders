const ORDER = import.meta.env.PUBLIC_ORDER_SERVICE_URL || 'http://localhost:8001';
const CATALOG = import.meta.env.PUBLIC_CATALOG_SERVICE_URL || 'http://localhost:3001';
const NOTIF = import.meta.env.PUBLIC_NOTIFICATION_SERVICE_URL || 'http://localhost:8081';

export async function createOrder(userId: string, items: { productId: string; quantity: number }[]) {
  const res = await fetch(`${ORDER}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, items })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getOrder(orderId: string) {
  const res = await fetch(`${ORDER}/orders/${orderId}`);
  if (!res.ok) return null;
  return res.json();
}

export async function listOrders(limit = 5) {
  const res = await fetch(`${ORDER}/orders?limit=${limit}`);
  if (!res.ok) return [];
  return res.json();
}

export async function getStock(productId: string) {
  const res = await fetch(`${CATALOG}/inventory/stock/${productId}`);
  return res.json();
}

export async function getNotifications(limit = 10) {
  const res = await fetch(`${NOTIF}/notifications?limit=${limit}`);
  if (!res.ok) return { notifications: [] };
  return res.json();
}

export async function getHealth(service: 'order' | 'catalog' | 'notif') {
  const base = service === 'order' ? ORDER : service === 'catalog' ? CATALOG : NOTIF;
  const res = await fetch(`${base}/health`);
  return res.json();
}
