export const USER_ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  USER: 'USER',
  COURIER: 'COURIER',
});

export const PRODUCT_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  DISCONTINUED: 'DISCONTINUED',
});

export const ORDER_STATUS = Object.freeze({
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
});

export const ORDER_PRIORITY = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
});

export const DELIVERY_STATUS = Object.freeze({
  ASSIGNED: 'ASSIGNED',
  PICKED_UP: 'PICKED_UP',
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  FAILED: 'FAILED',
});

export const MOCK_COLLECTIONS = Object.freeze({
  USERS: 'users',
  ORDERS: 'orders',
  DELIVERIES: 'deliveries',
  ALL: 'all',
});

export const USER_DOCUMENT_TYPES = Object.freeze({
  DNI: 'DNI',
  PASSPORT: 'PASSPORT',
  DRIVER_LICENSE: 'DRIVER_LICENSE',
  PROOF_OF_ADDRESS: 'PROOF_OF_ADDRESS',
  OTHER: 'OTHER',
});

export const ORDER_RECEIPT_TYPES = Object.freeze({
  PAYMENT_RECEIPT: 'PAYMENT_RECEIPT',
  DELIVERY_PROOF: 'DELIVERY_PROOF',
  INVOICE: 'INVOICE',
  OTHER: 'OTHER',
});