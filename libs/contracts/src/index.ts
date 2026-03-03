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

export type CatalogProductCreatedEvent = DomainEvent<
  'catalog.product.created.v1',
  {
    productId: string;
    sku: string;
    name: string;
    price: number;
  }
>;

export type CatalogProductUpdatedEvent = DomainEvent<
  'catalog.product.updated.v1',
  {
    productId: string;
    changes: Record<string, unknown>;
  }
>;

export type CatalogProductDeletedEvent = DomainEvent<
  'catalog.product.deleted.v1',
  {
    productId: string;
    deletedBy: string;
  }
>;
