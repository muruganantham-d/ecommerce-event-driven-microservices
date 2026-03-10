export type ProductResponse = {
  id: string;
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

export type DeleteProductResponse = {
  deleted: true;
  productId: string;
};
