import { useState, type FormEvent } from 'react';

import type { CreateProductInput, Product, UpdateProductInput } from '../api';

type ProductsPanelProps = {
  canManageProducts: boolean;
  isLoading: boolean;
  isMutating: boolean;
  onCreate: (input: CreateProductInput) => Promise<void>;
  onDelete: (productId: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onUpdate: (productId: string, input: UpdateProductInput) => Promise<void>;
  products: Product[];
};

export const ProductsPanel = ({
  canManageProducts,
  isLoading,
  isMutating,
  onCreate,
  onDelete,
  onRefresh,
  onUpdate,
  products,
}: ProductsPanelProps) => {
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingPrice, setEditingPrice] = useState('');

  const handleCreate = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    await onCreate({
      name: newName,
      price: Number.parseFloat(newPrice),
    });

    setNewName('');
    setNewPrice('');
  };

  const startEdit = (product: Product): void => {
    setEditingProductId(product.id);
    setEditingName(product.name);
    setEditingPrice(String(product.price));
  };

  const cancelEdit = (): void => {
    setEditingProductId(null);
    setEditingName('');
    setEditingPrice('');
  };

  const submitEdit = async (productId: string): Promise<void> => {
    await onUpdate(productId, {
      name: editingName,
      price: Number.parseFloat(editingPrice),
    });

    cancelEdit();
  };

  return (
    <section className="card products-panel">
      <div className="section-head">
        <h2>Products</h2>
        <button disabled={isLoading || isMutating} onClick={() => void onRefresh()} type="button">
          {isLoading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {canManageProducts ? (
        <form className="inline-form" onSubmit={(event) => void handleCreate(event)}>
          <input
            minLength={2}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Product name"
            required
            type="text"
            value={newName}
          />
          <input
            min="0"
            onChange={(event) => setNewPrice(event.target.value)}
            placeholder="Price"
            required
            step="0.01"
            type="number"
            value={newPrice}
          />
          <button disabled={isMutating} type="submit">
            {isMutating ? 'Saving...' : 'Create'}
          </button>
        </form>
      ) : (
        <p className="muted-text">
          Login as an ADMIN user to create, edit, or delete products.
        </p>
      )}

      {isLoading ? <p>Loading products...</p> : null}
      {!isLoading && products.length === 0 ? <p>No products available yet.</p> : null}

      <ul className="product-list">
        {products.map((product) => {
          const isEditing = editingProductId === product.id;

          return (
            <li className="product-item" key={product.id}>
              {isEditing ? (
                <div className="product-edit-row">
                  <input
                    minLength={2}
                    onChange={(event) => setEditingName(event.target.value)}
                    required
                    type="text"
                    value={editingName}
                  />
                  <input
                    min="0"
                    onChange={(event) => setEditingPrice(event.target.value)}
                    required
                    step="0.01"
                    type="number"
                    value={editingPrice}
                  />
                  <button
                    disabled={isMutating}
                    onClick={() => void submitEdit(product.id)}
                    type="button"
                  >
                    Save
                  </button>
                  <button disabled={isMutating} onClick={cancelEdit} type="button">
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <h3>{product.name}</h3>
                    <p>
                      {product.currency} {product.price.toFixed(2)}
                    </p>
                    {product.description ? <p>{product.description}</p> : null}
                  </div>
                  {canManageProducts ? (
                    <div className="product-actions">
                      <button
                        disabled={isMutating}
                        onClick={() => startEdit(product)}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        disabled={isMutating}
                        onClick={() => void onDelete(product.id)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
