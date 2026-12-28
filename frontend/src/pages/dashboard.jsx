import { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Gauge,
  ShieldCheck,
  AlertTriangle,
  Search,
  RefreshCw,
  MapPin,
} from 'lucide-react';
import LiveMap from '../components/LiveMap';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const DEMO_VEHICLES = [
  {
    id: 'VT-101',
    name: 'Velo Hauler 01',
    driver: 'Harpreet Gill',
    status: 'active',
    speed: 58,
    eta: '18 mins',
    lat: 30.7333,
    lng: 76.7794,
    route: [
      [30.6914, 76.7179],
      [30.715, 76.752],
      [30.7333, 76.7794],
      [30.768, 76.805],
    ],
  },
  {
    id: 'VT-102',
    name: 'Apex Express 04',
    driver: 'Rohan Verma',
    status: 'delayed',
    speed: 24,
    eta: '42 mins',
    lat: 30.68,
    lng: 76.72,
    route: [
      [30.64, 76.69],
      [30.665, 76.705],
      [30.68, 76.72],
    ],
  },
  {
    id: 'VT-103',
    name: 'NorthGrid Van 09',
    driver: 'Aman Thakur',
    status: 'active',
    speed: 63,
    eta: '12 mins',
    lat: 30.785,
    lng: 76.755,
    route: [
      [30.74, 76.74],
      [30.765, 76.748],
      [30.785, 76.755],
    ],
  },
];

function KpiCard({ icon: Icon, label, value, accent = 'text-sky-400' }) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/80 p-4 backdrop-blur">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <p className={`mt-2 text-2xl font-bold tracking-tight ${accent}`}>{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [vehicles, setVehicles] = useState(DEMO_VEHICLES);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [usingFallback, setUsingFallback] = useState(true);

  const loadVehicles = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('velotrack_token');
      const res = await fetch(`${API_BASE_URL}/vehicles`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const rows = Array.isArray(data) ? data : data?.vehicles;

      if (Array.isArray(rows) && rows.length > 0) {
        const normalized = rows.map((v, idx) => ({
          id: v._id || v.id || `VT-${idx + 1}`,
          name: v.name || v.vehicleNumber || `Unit ${idx + 1}`,
          driver: v.driver || 'Unassigned',
          status: v.status || 'active',
          speed: Number(v.speed ?? 0),
          eta: v.eta || 'Live',
          lat: Number(v.lat ?? 30.7333),
          lng: Number(v.lng ?? 76.7794),
          route: Array.isArray(v.route) ? v.route : [],
        }));
        setVehicles(normalized);
        setUsingFallback(false);
      } else {
        setVehicles(DEMO_VEHICLES);
        setUsingFallback(true);
      }
    } catch {
      setVehicles(DEMO_VEHICLES);
      setUsingFallback(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      const matchesStatus = statusFilter === 'all' || v.status === statusFilter;
      const matchesQuery =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.driver.toLowerCase().includes(q) ||
        String(v.id).toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [vehicles, search, statusFilter]);

  const activeCount = vehicles.filter((v) => v.status === 'active').length;
  const delayedCount = vehicles.filter((v) => v.status === 'delayed').length;
  const avgSpeed = vehicles.length
    ? Math.round(
        vehicles.reduce((acc, v) => acc + (Number(v.speed) || 0), 0) / vehicles.length
      )
    : 0;

  return (
    <div className="flex h-full flex-col gap-4 p-4 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">Fleet Control Tower</h1>
          <p className="text-xs text-slate-400">
            {usingFallback
              ? 'Showing live demo telemetry (backend /api/vehicles fallback active)'
              : 'Connected to Express & MongoDB telemetry feed'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadVehicles}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Syncing...' : 'Sync Fleet'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Truck}
          label="Active Vehicles"
          value={`${activeCount} / ${vehicles.length}`}
          accent="text-emerald-400"
        />
        <KpiCard
          icon={Gauge}
          label="Avg Fleet Speed"
          value={`${avgSpeed} km/h`}
          accent="text-sky-400"
        />
        <KpiCard
          icon={ShieldCheck}
          label="Geofence Status"
          value="Clear"
          accent="text-emerald-400"
        />
        <KpiCard
          icon={AlertTriangle}
          label="Open Alerts"
          value={delayedCount === 0 ? 'Clear' : `${delayedCount} Delay`}
          accent={delayedCount === 0 ? 'text-slate-300' : 'text-amber-400'}
        />
      </div>

      <div
        style={{ minHeight: 460 }}
        className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <div style={{ minHeight: 420 }} className="lg:col-span-2">
          <LiveMap vehicles={filtered} selectedVehicle={selected} />
        </div>

        <div className="flex flex-col rounded-xl border border-slate-700/60 bg-slate-900/80 p-4 backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200">Active Fleet</h2>
            <span className="text-xs text-slate-400">{filtered.length} units</span>
          </div>

          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search unit or driver..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
            />
          </div>

          <div className="mb-3 flex gap-1.5">
            {['all', 'active', 'delayed'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition ${
                  statusFilter === status
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {filtered.map((v) => {
              const isSelected = selected?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelected(v)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    isSelected
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">{v.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                        v.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {v.status}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {v.driver}
                    </span>
                    <span>{v.speed} km/h</span>
                  </div>
                </button>
              );
            })}

            {filtered.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                No vehicles match your filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}