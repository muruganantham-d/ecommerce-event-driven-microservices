import { useState, type FormEvent } from 'react';

import type { Credentials } from '../api';

type RegisterFormProps = {
  isLoading: boolean;
  onSubmit: (credentials: Credentials) => Promise<void>;
};

export const RegisterForm = ({
  isLoading,
  onSubmit,
}: RegisterFormProps) => {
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
      <h2>Register</h2>
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <label>
          <span>Email</span>
          <input
            autoComplete="email"
            name="register-email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>

        <label>
          <span>Password</span>
          <input
            autoComplete="new-password"
            minLength={8}
            name="register-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>

        <button disabled={isLoading} type="submit">
          {isLoading ? 'Registering...' : 'Register'}
        </button>
      </form>
    </section>
  );
};
