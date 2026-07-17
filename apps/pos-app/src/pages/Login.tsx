import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Field, Input, Logo } from '@moga/ui';
import { useSession, ApiError } from '../lib/auth';

export function LoginPage() {
  const { login } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(1200px 600px at 50% -10%, rgba(109,107,246,0.14), transparent), var(--moga-bg)',
      }}
    >
      <Card style={{ width: 380, padding: '2.2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.8rem' }}>
          <Logo height={34} />
        </div>
        <h1 style={{ fontSize: '1.15rem', textAlign: 'center', margin: '0 0 1.6rem', color: 'var(--moga-text-dim)', fontWeight: 500 }}>
          Inicia sesión en tu negocio
        </h1>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Field label="Correo">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@negocio.mx" autoFocus />
          </Field>
          <Field label="Contraseña">
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </Field>
          {error && <div style={{ color: 'var(--moga-bad)', fontSize: '0.85rem' }}>{error}</div>}
          <Button type="submit" disabled={loading} style={{ marginTop: '0.4rem' }}>
            {loading ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
