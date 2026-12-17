import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { InlineSpinner } from '../components/LoadingSpinner';

const ROLE_ROUTES = {
  CHEMICAL_SUPPLIER: '/dashboard/supplier',
  METALLURGY_SUPPLIER: '/dashboard/supplier',
  MANUFACTURER: '/dashboard/manufacturer',
  ASSEMBLER: '/dashboard/assembler',
  QUALITY_CONTROL: '/dashboard/auditor',
  AUDITOR: '/dashboard/auditor',
  INVENTORY: '/dashboard/manufacturer',
  COMMAND: '/dashboard/command',
};

const ROLES = [
  'Chemical Supplier',
  'Metallurgy Supplier',
  'Manufacturer',
  'Assembler',
  'Quality Control',
  'Auditor',
  'Base Inventory',
  'Command Officer',
];

export default function LoginPage() {
  const { account, role, loading, error, login } = useWallet();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (account && role && ROLE_ROUTES[role]) {
      navigate(ROLE_ROUTES[role], { replace: true });
    }
  }, [account, role, navigate]);

  const handleSubmit = (event) => {
    event.preventDefault();
    login(username, password);
  };

  return (
    <div className="min-h-screen bg-military-900 flex items-center justify-center px-4">
      <div
        className="absolute inset-0 opacity-5"
        style={{ backgroundImage: 'linear-gradient(#10b981 1px, transparent 1px), linear-gradient(90deg, #10b981 1px, transparent 1px)', backgroundSize: '40px 40px' }}
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-military-700 border border-military-500 mb-4 text-3xl">
            ⬡
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Defence Supply Chain</h1>
          <p className="text-slate-400 text-sm mt-1 font-mono">LOCAL GANACHE DEMO</p>
        </div>

        <div className="bg-military-800 border border-military-600 rounded-2xl p-8 shadow-2xl">
          <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-2 mb-6 text-center">
            <p className="text-red-400 text-xs font-mono tracking-widest">
              LOCAL DEMO — AUTHORISED ACCESS ONLY
            </p>
          </div>

          <h2 className="text-lg font-semibold text-white mb-1">Sign in</h2>
          <p className="text-slate-400 text-sm mb-6">
            Use a local demo account configured by the administrator. No wallet extension is needed.
          </p>

          {error && (
            <div className="bg-red-950 border border-red-700 rounded-lg px-4 py-3 mb-4">
              <p className="text-red-400 text-sm font-mono">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-xs text-slate-400 font-mono mb-1">
                USERNAME
              </label>
              <input
                id="username"
                name="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                required
                className="w-full bg-military-700 border border-military-500 rounded-lg px-3 py-3 text-sm text-white placeholder-slate-500 focus:border-accent font-mono"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-xs text-slate-400 font-mono mb-1">
                PASSWORD
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                className="w-full bg-military-700 border border-military-500 rounded-lg px-3 py-3 text-sm text-white placeholder-slate-500 focus:border-accent font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !username || !password}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-accent hover:bg-accent-dark text-white font-semibold transition-colors disabled:opacity-60"
            >
              {loading ? <><InlineSpinner /> Signing in…</> : 'Sign in'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-military-600">
            <p className="text-xs text-slate-500 font-mono mb-3">SYSTEM ROLES</p>
            <div className="grid grid-cols-2 gap-1.5">
              {ROLES.map((label) => (
                <div key={label} className="text-xs text-slate-500 font-mono px-2 py-1 bg-military-700 rounded">
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 font-mono mt-6">
          Local credentials · Ganache · No MetaMask connection
        </p>
      </div>
    </div>
  );
}
