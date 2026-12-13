import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

export default function ProfilePage() {
  const { user, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    refreshProfile().catch(() => {});
  }, [refreshProfile]);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  if (!user) return null;

  return (
    <section className="profile">
      <div className="avatar avatar-lg">{initials(user.name)}</div>
      <h1>{user.name}</h1>
      <p className="muted">{user.email}</p>
      <dl className="profile-facts">
        <div>
          <dt>Notes</dt>
          <dd>{user.noteCount ?? '—'}</dd>
        </div>
        <div>
          <dt>Member since</dt>
          <dd>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</dd>
        </div>
      </dl>
      <button type="button" className="btn btn-danger" onClick={handleLogout}>
        Log out
      </button>
    </section>
  );
}
