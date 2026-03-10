export type DomainEvent<TEventType extends string, TPayload> = {
  eventId: string;
  occurredAt: string;
  eventType: TEventType;
  payload: TPayload;
};

export type OrderCreatedEvent = DomainEvent<
  'order.created.v1',
  {
    orderId: string;
    userId: string;
    totalAmount: number;
    currency: string;
  }
>;

export type PaymentSucceededEvent = DomainEvent<
  'payment.succeeded.v1',
  {
    paymentId: string;
    orderId: string;
    amount: number;
    provider: string;
  }
>;

export type PaymentFailedEvent = DomainEvent<
  'payment.failed.v1',
  {
    paymentId: string;
    orderId: string;
    reason: string;
  }
>;

export type CatalogProductSnapshot = {
  productId: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  brand?: string;
  tags: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CatalogProductCreatedEvent = DomainEvent<
  'catalog.product.created.v1',
  {
    product: CatalogProductSnapshot;
  }
>;

export type CatalogProductUpdatedEvent = DomainEvent<
  'catalog.product.updated.v1',
  {
    product: CatalogProductSnapshot;
  }
>;

export type CatalogProductDeletedEvent = DomainEvent<
  'catalog.product.deleted.v1',
  {
    productId: string;
  }
>;
