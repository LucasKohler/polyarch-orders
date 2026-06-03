/**
 * Minimal CloudEvents 1.0 envelope (see docs/EVENT-CATALOG.md for contract).
 */
export interface CloudEvent<T = any> {
  specversion: '1.0';
  type: string;           // e.g. "inventory.v1.reserved"
  source: string;
  id: string;
  time: string;
  datacontenttype: 'application/json';
  data: T;
}

export function createCloudEvent<T>(type: string, source: string, data: T): CloudEvent<T> {
  return {
    specversion: '1.0',
    type,
    source,
    id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2),
    time: new Date().toISOString(),
    datacontenttype: 'application/json',
    data,
  };
}
