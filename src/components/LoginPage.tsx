import { useState } from 'react';
import { FolderKanban } from 'lucide-react';

interface LoginPageProps {
  onLogin: () => void;
}

export const LoginPage = ({ onLogin }: LoginPageProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepSession, setKeepSession] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setError('Ingresa tu correo electrónico.');
      return;
    }
    onLogin();
  };

  return (
    <div className="login-shell">
      <div className="login-form-panel">
        <div className="login-form-wrap">
          <div className="login-logo">
            <FolderKanban size={28} />
          </div>

          <h1 className="login-title">Bienvenido a OrbitFlow</h1>
          <p className="login-subtitle">Gestiona tu equipo, sprints y entregas en un solo lugar.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label className="login-label" htmlFor="login-email">
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                className="login-input"
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="tu@empresa.com"
                autoFocus
                autoComplete="email"
              />
            </div>

            <div className="login-field">
              <label className="login-label" htmlFor="login-password">
                Contraseña
              </label>
              <input
                id="login-password"
                type="password"
                className="login-input"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>

            {error && <p className="login-error">{error}</p>}

            <div className="login-row">
              <label className="login-check-label">
                <input
                  type="checkbox"
                  checked={keepSession}
                  onChange={e => setKeepSession(e.target.checked)}
                />
                Mantener sesión iniciada
              </label>
              <button type="button" className="login-link">
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <button type="submit" className="login-btn">
              Iniciar sesión
            </button>
          </form>

          <p className="login-footer">
            ¿No tienes cuenta?{' '}
            <button type="button" className="login-link">
              Contacta a tu administrador.
            </button>
          </p>
        </div>
      </div>

      <div className="login-brand-panel">
        <div className="login-illustration">
          <div className="login-kanban-demo">
            <div className="lk-column">
              <div className="lk-col-header" />
              <div className="lk-card lk-card-blue" />
              <div className="lk-card lk-card-blue lk-card-short" />
              <div className="lk-card lk-card-blue" />
            </div>
            <div className="lk-column">
              <div className="lk-col-header lk-col-header-yellow" />
              <div className="lk-card lk-card-yellow" />
              <div className="lk-card lk-card-yellow lk-card-short lk-card-float" />
            </div>
            <div className="lk-column">
              <div className="lk-col-header lk-col-header-green" />
              <div className="lk-card lk-card-green lk-card-short" />
              <div className="lk-card lk-card-green" />
            </div>
          </div>
          <div className="lk-drag-card" />
        </div>
        <p className="login-brand-tagline">
          ¿Nuevo en OrbitFlow?{' '}
          <button type="button" className="login-link-white">
            Consulta la guía del workspace.
          </button>
        </p>
      </div>
    </div>
  );
};
