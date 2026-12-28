 import { Component, useEffect, useState } from 'react';
import {
  Truck,
  LayoutDashboard,
  Send,
  History,
  LogIn,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import Login from './pages/Login';
import Dashboard from './pages/dashboard';
import * as DispatchModule from './pages/Dispatch';
import * as RoutesReplayModule from './pages/RoutesReplay';

const DispatchPage =
  DispatchModule.default ||
  DispatchModule.Dispatch ||
  (() => (
    <div className="p-6 text-slate-300">
      <h1 className="text-xl font-bold text-white">Dispatch Center</h1>
      <p className="mt-2 text-sm text-slate-400">
        Assign drivers, update shipment priorities, and monitor live dispatch queues.
      </p>
    </div>
  ));

const RoutesReplayPage =
  RoutesReplayModule.default ||
  RoutesReplayModule.RoutesReplay ||
  (() => (
    <div className="p-6 text-slate-300">
      <h1 className="text-xl font-bold text-white">Routes Replay</h1>
      <p className="mt-2 text-sm text-slate-400">
        Inspect historical GPS breadcrumbs, stop durations, and corridor speeds.
      </p>
    </div>
  ));

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-950 p-6 text-slate-100">
          <div className="mx-auto max-w-2xl rounded-xl border border-rose-500/40 bg-rose-950/40 p-5">
            <h2 className="text-base font-bold text-rose-300">Runtime Render Error</h2>
            <pre className="mt-3 overflow-x-auto text-xs text-rose-100">
              {String(this.state.error?.stack || this.state.error?.message || this.state.error)}
            </pre>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function normalizePath(raw) {
  if (!raw || raw === '/') return '/dashboard';
  return raw.toLowerCase();
}

function getStoredToken() {
  return (
    localStorage.getItem('velotrack_token') ||
    localStorage.getItem('token') ||
    ''
  );
}

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/dispatch', label: 'Dispatch', icon: Send },
  { path: '/routes-replay', label: 'Routes Replay', icon: History },
  { path: '/login', label: 'Login Page', icon: LogIn },
];

function AppShell() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));
  const [token, setToken] = useState(() => getStoredToken());
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setPath(normalizePath(window.location.pathname));
      setToken(getStoredToken());
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('velotrack-auth-change', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('velotrack-auth-change', sync);
    };
  }, []);

  const navigate = (nextPath) => {
    const target = normalizePath(nextPath);
    window.history.pushState({}, '', target);
    setPath(target);
    setToken(getStoredToken());
    setMobileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('velotrack_token');
    localStorage.removeItem('token');
    localStorage.removeItem('velotrack_user');
    setToken('');
    window.dispatchEvent(new Event('velotrack-auth-change'));
    navigate('/login');
  };

  if (path === '/login') {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="fixed left-4 top-4 z-50 rounded-lg border border-cyan-400/30 bg-slate-950/90 px-3 py-1.5 text-xs font-medium text-cyan-200 backdrop-blur hover:bg-slate-900"
        >
          Back to Dashboard
        </button>
        <Login />
      </div>
    );
  }

  let ActivePage = Dashboard;
  if (path === '/dispatch') ActivePage = DispatchPage;
  if (path === '/routes-replay') ActivePage = RoutesReplayPage;

  return (
    <div className="flex min-h-screen bg-[#040814] text-slate-100">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-800/90 bg-slate-950/90 p-4 md:flex">
        <div className="flex items-center gap-2.5 px-2 py-2 text-cyan-400">
          <Truck className="h-6 w-6" />
          <span className="text-base font-bold tracking-tight text-white">VeloTrack 3D</span>
        </div>

        <nav className="mt-6 flex-1 space-y-1">
          {NAV_ITEMS.map(({ path: itemPath, label, icon: Icon }) => {
            const active = path === itemPath;
            return (
              <button
                key={itemPath}
                type="button"
                onClick={() => navigate(itemPath)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'border border-cyan-400/30 bg-cyan-500/15 text-cyan-200'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/90 pt-3">
          <div className="mb-2 px-2 text-[11px] text-slate-400">
            Session: {token ? 'Active' : 'Guest Preview'}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out / Login</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-950/80 px-4 py-2.5 md:hidden">
          <div className="flex items-center gap-2 text-cyan-400">
            <Truck className="h-5 w-5" />
            <span className="text-sm font-bold text-white">VeloTrack 3D</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg border border-slate-700 p-1.5 text-slate-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </header>

        {mobileOpen && (
          <div className="space-y-1 border-b border-slate-800 bg-slate-950 p-3 md:hidden">
            {NAV_ITEMS.map(({ path: itemPath, label, icon: Icon }) => (
              <button
                key={itemPath}
                type="button"
                onClick={() => navigate(itemPath)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        <main className="min-w-0 flex-1">
          <ActivePage />
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}