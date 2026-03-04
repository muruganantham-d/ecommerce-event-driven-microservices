import { useEffect, useState } from 'react';

import {
  type HealthResponse,
  fetchApiGatewayHealth,
  fetchAuthServiceHealth,
} from './api';

import './index.css';

type HealthState = {
  isLoading: boolean;
  data: HealthResponse | null;
  error: string | null;
};

const initialState: HealthState = {
  isLoading: true,
  data: null,
  error: null,
};

type HealthCardProps = {
  title: string;
  state: HealthState;
};

const HealthCard = ({ title, state }: HealthCardProps) => {
  return (
    <section className="health-card">
      <h2>{title}</h2>
      {state.isLoading ? <p>Loading...</p> : null}
      {state.error ? <p className="error">{state.error}</p> : null}
      {state.data ? (
        <dl className="health-details">
          <div>
            <dt>Service</dt>
            <dd>{state.data.service}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{state.data.status}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{new Date(state.data.time).toLocaleString()}</dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
};

const App = () => {
  const [gatewayHealth, setGatewayHealth] = useState<HealthState>(initialState);
  const [authHealth, setAuthHealth] = useState<HealthState>(initialState);

  const loadHealth = async (): Promise<void> => {
    setGatewayHealth(initialState);
    setAuthHealth(initialState);

    const [gatewayResult, authResult] = await Promise.allSettled([
      fetchApiGatewayHealth(),
      fetchAuthServiceHealth(),
    ]);

    if (gatewayResult.status === 'fulfilled') {
      setGatewayHealth({
        isLoading: false,
        data: gatewayResult.value,
        error: null,
      });
    } else {
      setGatewayHealth({
        isLoading: false,
        data: null,
        error: gatewayResult.reason instanceof Error ? gatewayResult.reason.message : 'Request failed.',
      });
    }

    if (authResult.status === 'fulfilled') {
      setAuthHealth({
        isLoading: false,
        data: authResult.value,
        error: null,
      });
    } else {
      setAuthHealth({
        isLoading: false,
        data: null,
        error: authResult.reason instanceof Error ? authResult.reason.message : 'Request failed.',
      });
    }
  };

  useEffect(() => {
    void loadHealth();
  }, []);

  return (
    <main className="app-shell">
      <header className="hero">
        <p className="eyebrow">Phase 2 Scaffold</p>
        <h1>Service Health Dashboard</h1>
        <p className="subtitle">
          This page checks the API gateway directly and the auth service through the gateway proxy.
        </p>
        <button className="refresh-button" onClick={() => void loadHealth()} type="button">
          Refresh
        </button>
      </header>

      <section className="health-grid">
        <HealthCard title="API Gateway" state={gatewayHealth} />
        <HealthCard title="Auth Service (via API Gateway)" state={authHealth} />
      </section>
    </main>
  );
};

export default App;
