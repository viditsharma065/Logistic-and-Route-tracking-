import { useRef, useState } from 'react';
import {
  Truck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Radio,
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function enterDashboard(token, user) {
  localStorage.setItem('velotrack_token', token);
  localStorage.setItem('token', token);
  localStorage.setItem('velotrack_user', JSON.stringify(user));

  window.dispatchEvent(new Event('velotrack-auth-change'));
  window.history.pushState({}, '', '/dashboard');
  window.dispatchEvent(new PopStateEvent('popstate'));

  setTimeout(() => {
    if (window.location.pathname.toLowerCase() === '/login') {
      window.location.assign('/dashboard');
    }
  }, 60);
}

export default function Login() {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const [email, setEmail] = useState('dispatch@velotrack3d.io');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 10,
      ry: (x - 0.5) * 12,
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || `Auth failed (${res.status})`);
      }

      enterDashboard(
        data?.token || 'velotrack-session-token',
        data?.user || { name: 'Fleet Dispatcher', email, role: 'dispatcher' }
      );
    } catch (err) {
      const unreachable =
        err?.name === 'AbortError' || /failed to fetch|networkerror/i.test(err?.message || '');

      if (unreachable) {
        enterDashboard('offline-dispatcher-token', {
          name: 'Fleet Dispatcher (Offline Mode)',
          email,
          role: 'dispatcher',
        });
      } else {
        setError(err?.message || 'Sign in failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = () => {
    enterDashboard('demo-dispatcher-token', {
      name: 'Fleet Dispatcher',
      email,
      role: 'dispatcher',
    });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#040814] p-4 text-white"
      style={{ perspective: '1200px' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 20%, rgba(34,211,238,0.35), transparent 42%), radial-gradient(circle at 82% 78%, rgba(16,185,129,0.28), transparent 45%), radial-gradient(circle at 55% 12%, rgba(168,85,247,0.24), transparent 40%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[-28%] h-[68%] opacity-30"
        style={{
          transform: 'rotateX(64deg) scale(1.35)',
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.25) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      <div
        ref={cardRef}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: 'preserve-3d',
          transition: 'transform 160ms ease-out',
        }}
        className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-cyan-400/25 bg-slate-950/80 shadow-[0_30px_90px_-15px_rgba(6,182,212,0.35)] backdrop-blur-xl md:grid-cols-2"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-60"
          style={{
            background: `radial-gradient(420px circle at ${tilt.gx}% ${tilt.gy}%, rgba(56,189,248,0.16), transparent 65%)`,
          }}
        />

        <div
          style={{ transform: 'translateZ(24px)' }}
          className="relative flex flex-col justify-between bg-linear-to-br from-cyan-500/20 via-indigo-600/15 to-emerald-500/20 p-8 md:p-10"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>3D Telemetry Mesh</span>
            </div>

            <div className="mt-5 flex items-center gap-2.5 text-cyan-300">
              <Truck className="h-7 w-7" />
              <span className="text-xl font-bold tracking-tight text-white">VeloTrack 3D</span>
            </div>

            <h2 className="mt-6 text-3xl font-bold leading-tight text-white">
              Real-time fleet command &amp;{' '}
              <span className="bg-linear-to-r from-cyan-300 via-emerald-300 to-fuchsia-300 bg-clip-text text-transparent">
                route intelligence.
              </span>
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Monitor live telemetry, replay historical corridors, switch map layers, and
              coordinate dispatch operations across Chandigarh, Mohali, and regional hubs.
            </p>
          </div>

          <div className="mt-10 space-y-2.5 rounded-2xl border border-emerald-400/25 bg-slate-950/70 p-4 text-xs">
            <div className="flex items-center justify-between text-emerald-300">
              <span className="inline-flex items-center gap-2 font-semibold">
                <ShieldCheck className="h-4 w-4" />
                Live Telemetry Pipeline
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-cyan-300">
                <Radio className="h-3 w-3 animate-pulse" />
                OSM + 3D
              </span>
            </div>
            <p className="text-slate-400">
              Auto-falls back to local dispatcher session if Express API (:5000) is offline.
            </p>
          </div>
        </div>

        <div
          style={{ transform: 'translateZ(16px)' }}
          className="relative z-20 flex flex-col justify-center bg-slate-950/60 p-8 md:p-10"
        >
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">Sign in</h1>
            <p className="mt-1 text-sm text-slate-400">
              Enter your dispatcher credentials to access the control tower.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-400/80" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-2.5 pl-10 pr-3 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400/80" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-cyan-500 via-sky-500 to-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110 disabled:opacity-60"
            >
              <span>{loading ? 'Connecting...' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={handleDemoAccess}
              className="w-full rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/10 px-4 py-2.5 text-xs font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/20"
            >
              Continue with Demo Dispatcher Access
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}