import type { AuthUser } from '../api';

type UserPanelProps = {
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  onFetchMe: () => Promise<void>;
  onLogout: () => Promise<void>;
  onRefresh: () => Promise<void>;
  user: AuthUser | null;
};

const tokenPreview = (token: string | null): string => {
  if (!token) {
    return 'Not set';
  }

  if (token.length <= 20) {
    return token;
  }

  return `${token.slice(0, 12)}...${token.slice(-8)}`;
};

export const UserPanel = ({
  accessToken,
  refreshToken,
  isLoading,
  onFetchMe,
  onLogout,
  onRefresh,
  user,
}: UserPanelProps) => {
  return (
    <section className="card">
      <h2>Current User</h2>

      {user ? (
        <dl className="user-details">
          <div>
            <dt>ID</dt>
            <dd>{user.id}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{user.role}</dd>
          </div>
        </dl>
      ) : (
        <p>No user loaded yet.</p>
      )}

      <div className="token-preview">
        <p>
          <strong>Access:</strong> {tokenPreview(accessToken)}
        </p>
        <p>
          <strong>Refresh:</strong> {tokenPreview(refreshToken)}
        </p>
      </div>

      <div className="actions-row">
        <button disabled={isLoading || !accessToken} onClick={() => void onFetchMe()} type="button">
          Load /me
        </button>
        <button disabled={isLoading || !refreshToken} onClick={() => void onRefresh()} type="button">
          Refresh Tokens
        </button>
        <button disabled={isLoading || !refreshToken} onClick={() => void onLogout()} type="button">
          Logout
        </button>
      </div>
    </section>
  );
};
