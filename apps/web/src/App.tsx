import { useEffect, useState } from 'react';

import {
  createProduct,
  deleteProduct,
  fetchCurrentUser,
  fetchProducts,
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
  updateProduct,
  type AuthTokens,
  type AuthUser,
  type CreateProductInput,
  type Credentials,
  type Product,
  type UpdateProductInput,
} from './api';
import { LoginForm } from './components/LoginForm';
import { ProductsPanel } from './components/ProductsPanel';
import { RegisterForm } from './components/RegisterForm';
import { UserPanel } from './components/UserPanel';

import './index.css';

const App = () => {
  const [session, setSession] = useState<AuthTokens | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [productsLoading, setProductsLoading] = useState<boolean>(true);
  const [productsMutation, setProductsMutation] = useState<string | null>(null);

  const isBusy = activeAction !== null;
  const isProductMutating = productsMutation !== null;
  const canManageProducts = currentUser?.role === 'ADMIN';

  const applySession = (nextSession: AuthTokens): void => {
    setSession(nextSession);
    setCurrentUser(nextSession.user);
  };

  const runAction = async (
    actionName: string,
    action: () => Promise<void>,
  ): Promise<void> => {
    setActiveAction(actionName);
    setError(null);

    try {
      await action();
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error ? caughtError.message : 'Request failed.',
      );
    } finally {
      setActiveAction(null);
    }
  };

  const runProductAction = async (
    actionName: string,
    action: () => Promise<void>,
  ): Promise<void> => {
    setProductsMutation(actionName);
    setError(null);

    try {
      await action();
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error ? caughtError.message : 'Request failed.',
      );
    } finally {
      setProductsMutation(null);
    }
  };

  const loadProducts = async (): Promise<void> => {
    setProductsLoading(true);

    try {
      const fetchedProducts = await fetchProducts();
      setProducts(fetchedProducts);
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error ? caughtError.message : 'Request failed.',
      );
    } finally {
      setProductsLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, []);

  const handleRegister = async (credentials: Credentials): Promise<void> => {
    await runAction('register', async () => {
      const createdSession = await registerUser(credentials);
      applySession(createdSession);
    });
  };

  const handleLogin = async (credentials: Credentials): Promise<void> => {
    await runAction('login', async () => {
      const nextSession = await loginUser(credentials);
      applySession(nextSession);
    });
  };

  const handleLoadMe = async (): Promise<void> => {
    if (!session?.accessToken) {
      setError('Access token is not available. Register or login first.');
      return;
    }

    await runAction('me', async () => {
      const user = await fetchCurrentUser(session.accessToken);
      setCurrentUser(user);
    });
  };

  const handleRefresh = async (): Promise<void> => {
    if (!session?.refreshToken) {
      setError('Refresh token is not available. Register or login first.');
      return;
    }

    await runAction('refresh', async () => {
      const refreshedSession = await refreshSession(session.refreshToken);
      applySession(refreshedSession);
    });
  };

  const handleLogout = async (): Promise<void> => {
    if (!session?.refreshToken) {
      setSession(null);
      setCurrentUser(null);
      return;
    }

    await runAction('logout', async () => {
      await logoutSession(session.refreshToken);
      setSession(null);
      setCurrentUser(null);
    });
  };

  const requireAdminAccessToken = (): string | null => {
    if (!session?.accessToken) {
      setError('Access token is required. Login first.');
      return null;
    }

    if (!canManageProducts) {
      setError('Only ADMIN users can manage products.');
      return null;
    }

    return session.accessToken;
  };

  const handleCreateProduct = async (
    input: CreateProductInput,
  ): Promise<void> => {
    const accessToken = requireAdminAccessToken();

    if (!accessToken) {
      return;
    }

    await runProductAction('create-product', async () => {
      await createProduct(input, accessToken);
      await loadProducts();
    });
  };

  const handleUpdateProduct = async (
    productId: string,
    input: UpdateProductInput,
  ): Promise<void> => {
    const accessToken = requireAdminAccessToken();

    if (!accessToken) {
      return;
    }

    await runProductAction('update-product', async () => {
      await updateProduct(productId, input, accessToken);
      await loadProducts();
    });
  };

  const handleDeleteProduct = async (productId: string): Promise<void> => {
    const accessToken = requireAdminAccessToken();

    if (!accessToken) {
      return;
    }

    await runProductAction('delete-product', async () => {
      await deleteProduct(productId, accessToken);
      await loadProducts();
    });
  };

  return (
    <main className="app-shell">
      <header className="hero">
        <p className="eyebrow">Phase 5</p>
        <h1>Authentication + Catalog Foundation</h1>
        <p className="subtitle">
          Register, login, manage session, and browse catalog products through the
          API gateway. Product mutations are enabled only for ADMIN users.
        </p>
      </header>

      {error ? <p className="error-banner">{error}</p> : null}

      <section className="auth-grid">
        <RegisterForm isLoading={isBusy} onSubmit={handleRegister} />
        <LoginForm isLoading={isBusy} onSubmit={handleLogin} />
      </section>

      <UserPanel
        accessToken={session?.accessToken ?? null}
        isLoading={isBusy}
        onFetchMe={handleLoadMe}
        onLogout={handleLogout}
        onRefresh={handleRefresh}
        refreshToken={session?.refreshToken ?? null}
        user={currentUser}
      />

      <ProductsPanel
        canManageProducts={canManageProducts}
        isLoading={productsLoading}
        isMutating={isProductMutating}
        onCreate={handleCreateProduct}
        onDelete={handleDeleteProduct}
        onRefresh={loadProducts}
        onUpdate={handleUpdateProduct}
        products={products}
      />
    </main>
  );
};

export default App;
