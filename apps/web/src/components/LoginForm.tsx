import { useState, type FormEvent } from 'react';

import type { Credentials } from '../api';

type LoginFormProps = {
  isLoading: boolean;
  onSubmit: (credentials: Credentials) => Promise<void>;
};

export const LoginForm = ({ isLoading, onSubmit }: LoginFormProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    await onSubmit({
      email,
      password,
    });
  };

  return (
    <section className="card">
      <h2>Login</h2>
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <label>
          <span>Email</span>
          <input
            autoComplete="email"
            name="login-email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>

        <label>
          <span>Password</span>
          <input
            autoComplete="current-password"
            minLength={8}
            name="login-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>

        <button disabled={isLoading} type="submit">
          {isLoading ? 'Signing in...' : 'Login'}
        </button>
      </form>
    </section>
  );
};
