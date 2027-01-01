import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import LivingCircuit from '@/components/LivingCircuit';
import { api } from './api';

export default function Login({ onSignIn, overlay }) {
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { isInitial } = await api('/login', { method: 'POST', body: { password } });
      onSignIn(isInitial);
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };

  return (
    <div className={`fixed inset-0 z-[500] grid place-items-center overflow-y-auto px-5 ${overlay ? 'bg-black/85' : 'bg-bg-dark'}`}>
      {!overlay && <LivingCircuit />}
      <form onSubmit={submit} className="relative w-full max-w-sm rounded-2xl border border-white/15 bg-surface p-8">
        <img src="/assets/logo.png" alt="" width="80" height="80" className="mx-auto size-20" />
        <h1 className="mt-4 text-center text-2xl font-bold text-white">{overlay ? 'Sign in again' : 'Nexora admin'}</h1>
        {overlay && <p className="mt-2 text-center text-sm text-text-secondary">Your session ended. Nothing you typed is lost.</p>}
        {/* Lets password managers file the login under a name. */}
        <input type="text" name="username" value="nexora-admin" autoComplete="username" readOnly hidden />
        <label className="mt-7 block text-sm font-semibold text-white" htmlFor="admin-password">Password</label>
        <div className="relative mt-1.5">
          <input
            id="admin-password"
            type={shown ? 'text' : 'password'}
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'login-error' : undefined}
            className="h-12 w-full rounded-lg border border-white/20 bg-[#0d0f22] pl-4 pr-12 text-white focus:border-primary focus:outline-none"
          />
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'} className="absolute right-1 top-1 grid size-10 place-items-center rounded-lg text-text-secondary hover:text-white">{shown ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        {error && <p id="login-error" role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        <button type="submit" disabled={busy} className="btn btn-primary mt-6 w-full">{busy ? 'Checking...' : 'Sign in'}</button>
        {/* Not over an open editor: leaving from there would lose what was typed. */}
        {!overlay && <Link to="/" className="btn btn-ghost mt-3 w-full"><ArrowLeft size={17} /> Back to website</Link>}
      </form>
    </div>
  );
}
