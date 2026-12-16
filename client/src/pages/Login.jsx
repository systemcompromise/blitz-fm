import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button, ErrorBox, Field, PageLoader, TextInput } from '../components/ui.jsx';
import { useAuth } from '../context/auth.jsx';
import { useTitle } from '../hooks/index.js';

export default function Login() {
  const { user, checking, login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useTitle('Masuk');

  if (checking) return <PageLoader />;
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(form.username, form.password);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <div className="flex items-center justify-center gap-4">
          <img src="/logo-blitz.png" alt="Blitz" className="h-12 w-auto" />
          <img src="/logo-charged.png" alt="Charged" className="h-14 w-auto" />
        </div>
        <div className="text-center">
          <h1 className="text-lg font-semibold">Pengelolaan Form Unit</h1>
          <p className="text-sm text-muted">Silakan masuk untuk melanjutkan</p>
        </div>
        <ErrorBox error={error} />
        <Field label="Username">
          <TextInput value={form.username} onChange={(username) => setForm((f) => ({ ...f, username }))} autoComplete="username" autoCapitalize="none" autoFocus />
        </Field>
        <Field label="Password">
          <TextInput type="password" value={form.password} onChange={(password) => setForm((f) => ({ ...f, password }))} autoComplete="current-password" />
        </Field>
        <Button type="submit" variant="primary" className="w-full" loading={busy}>
          Masuk
        </Button>
        <p className="border-t border-slate-100 pt-3 text-center text-sm">
          <Link to="/isi" className="font-medium text-brand-600 hover:underline">
            Isi form tanpa login
          </Link>
        </p>
      </form>
    </div>
  );
}
