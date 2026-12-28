import { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Gauge,
  MapPin,
  Clock,
  Fuel,
  Route,
  Download,
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const CORRIDORS = {
  mohali_chd: {
    id: 'mohali_chd',
    label: 'Mohali Depot -> Chandigarh IT Park',
    unit: 'Velo Hauler 01',
    distanceKm: 24.8,
    etaDelta: '+6 min',
    fuelLiters: 5.4,
    checkpoints: [
      { time: '08:00', location: 'Mohali Depot', speed: 0, x: 12, y: 78, note: 'Pre-trip inspection complete' },
      { time: '08:18', location: 'Phase 7 Chowk', speed: 42, x: 31, y: 62, note: 'Morning dispatch release' },
      { time: '08:36', location: 'Sector 43 ISBT', speed: 34, x: 54, y: 49, note: 'Signal congestion on Madhya Marg' },
      { time: '08:52', location: 'Tribune Chowk', speed: 51, x: 74, y: 31, note: 'Smooth merge onto corridor' },
      { time: '09:08', location: 'Chandigarh IT Park', speed: 18, x: 90, y: 18, note: 'Docking bay arrival' },
    ],
  },
  zirakpur_pkl: {
    id: 'zirakpur_pkl',
    label: 'Zirakpur Hub -> Panchkula Sector 12',
    unit: 'Apex Express 04',
    distanceKm: 19.2,
    etaDelta: '+19 min',
    fuelLiters: 4.9,
    checkpoints: [
      { time: '07:30', location: 'Zirakpur Hub', speed: 0, x: 14, y: 82, note: 'Manifest verified' },
      { time: '07:55', location: 'Ghaggar Bridge', speed: 24, x: 38, y: 66, note: 'Delayed: lane maintenance' },
      { time: '08:22', location: 'MDC Chowk', speed: 47, x: 65, y: 40, note: 'Recovered pace' },
      { time: '08:45', location: 'Panchkula Sector 12', speed: 12, x: 89, y: 22, note: 'Unloading queue' },
    ],
  },
  kharar_una: {
    id: 'kharar_una',
    label: 'Kharar Bypass -> Una Corridor',
    unit: 'NorthGrid Van 09',
    distanceKm: 96.5,
    etaDelta: '-4 min',
    fuelLiters: 14.2,
    checkpoints: [
      { time: '06:15', location: 'Kharar Bypass', speed: 48, x: 10, y: 80, note: 'Highway entry' },
      { time: '06:55', location: 'Morinda Toll', speed: 68, x: 36, y: 58, note: 'FastTag clear' },
      { time: '07:40', location: 'Anandpur Sahib', speed: 61, x: 64, y: 36, note: 'Steady cruise' },
      { time: '08:25', location: 'Una Hub', speed: 22, x: 91, y: 16, note: 'On-schedule check-in' },
    ],
  },
};

export default function RoutesReplay() {
  const [corridorKey, setCorridorKey] = useState('mohali_chd');
  const [checkpoints, setCheckpoints] = useState(CORRIDORS.mohali_chd.checkpoints);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMult, setSpeedMult] = useState(1);
  const [sourceNote, setSourceNote] = useState('Local corridor telemetry');

  const corridor = CORRIDORS[corridorKey];

  useEffect(() => {
    let active = true;
    setCheckpoints(CORRIDORS[corridorKey].checkpoints);
    setIndex(0);
    setPlaying(false);

    fetch(`${API_BASE_URL}/route-history?corridor=${encodeURIComponent(corridorKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.checkpoints) || data.checkpoints.length === 0) return;
        setCheckpoints(data.checkpoints);
        setSourceNote('Synced from Express /api/route-history');
      })
      .catch(() => {
        if (active) setSourceNote('Fallback corridor telemetry (API offline)');
      });

    return () => {
      active = false;
    };
  }, [corridorKey]);

  useEffect(() => {
    if (!playing) return;
    const intervalMs = Math.max(300, Math.round(1200 / speedMult));
    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev + 1 >= checkpoints.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [playing, speedMult, checkpoints.length]);

  const current = checkpoints[index] || checkpoints[0];

  const stats = useMemo(() => {
    const speeds = checkpoints.map((c) => Number(c.speed || 0));
    const avg = speeds.length ? Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length) : 0;
    const peak = speeds.length ? Math.max(...speeds) : 0;
    return { avg, peak };
  }, [checkpoints]);

  const activePolyline = checkpoints
    .slice(0, index + 1)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

  const fullPolyline = checkpoints.map((p) => `${p.x},${p.y}`).join(' ');

  const exportCsv = () => {
    const header = 'time,location,speed_kmh,note\n';
    const rows = checkpoints
      .map((c) => `"${c.time}","${c.location}",${c.speed},"${c.note}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${corridorKey}-replay.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 p-4 text-slate-100 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Routes Replay</h1>
          <p className="text-xs text-slate-400">
            {corridor.unit} · {sourceNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={corridorKey}
            onChange={(e) => setCorridorKey(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white outline-none focus:border-cyan-400"
          >
            {Object.values(CORRIDORS).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          {[1, 2, 4].map((mult) => (
            <button
              key={mult}
              type="button"
              onClick={() => setSpeedMult(mult)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                speedMult === mult
                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {mult}x
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              if (index >= checkpoints.length - 1) setIndex(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-linear-to-r from-cyan-500 to-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:brightness-110"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{playing ? 'Pause' : 'Play Replay'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex(0);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-cyan-200 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Route className="h-4 w-4 text-cyan-400" />
            <span>Corridor Distance</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-white">{corridor.distanceKm} km</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Gauge className="h-4 w-4 text-emerald-400" />
            <span>Avg / Peak Speed</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-white">
            {stats.avg}{' '}
            <span className="text-xs font-normal text-slate-400">/ {stats.peak} km/h</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock className="h-4 w-4 text-amber-400" />
            <span>ETA Variance</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-amber-300">{corridor.etaDelta}</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Fuel className="h-4 w-4 text-fuchsia-400" />
            <span>Est. Fuel Burn</span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-white">{corridor.fuelLiters} L</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div
          className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-slate-950 p-4 lg:col-span-2"
          style={{ perspective: '900px' }}
        >
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-cyan-300">3D Corridor Projection</span>
            <span className="text-slate-400">
              Checkpoint {index + 1} of {checkpoints.length}
            </span>
          </div>

          <div
            className="relative h-60 w-full rounded-xl border border-slate-800 bg-linear-to-br from-slate-900 via-[#071326] to-slate-950"
            style={{ transform: 'rotateX(16deg)' }}
          >
            <svg viewBox="0 0 100 100" className="h-full w-full">
              <polyline
                fill="none"
                stroke="rgba(148,163,184,0.35)"
                strokeWidth="1.4"
                strokeDasharray="3 2"
                points={fullPolyline}
              />
              <polyline fill="none" stroke="#22d3ee" strokeWidth="2.4" points={activePolyline} />
              {checkpoints.map((pt, i) => (
                <g
                  key={pt.time}
                  onClick={() => {
                    setPlaying(false);
                    setIndex(i);
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={i === index ? 4.2 : 2.6}
                    fill={i <= index ? '#34d399' : '#475569'}
                    stroke="#0f172a"
                    strokeWidth="1"
                  />
                </g>
              ))}
            </svg>

            <div className="absolute bottom-3 left-3 rounded-lg border border-slate-700/80 bg-slate-950/85 px-3 py-1.5 text-xs">
              <span className="font-semibold text-white">{current.location}</span>
              <span className="ml-2 text-cyan-300">
                {current.time} · {current.speed} km/h
              </span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={checkpoints.length - 1}
            value={index}
            onChange={(e) => {
              setPlaying(false);
              setIndex(Number(e.target.value));
            }}
            className="mt-4 w-full accent-cyan-400"
          />
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <MapPin className="h-4 w-4 text-emerald-400" />
            <span>Breadcrumb Log</span>
          </div>
          <div className="space-y-2">
            {checkpoints.map((pt, i) => {
              const isCurrent = i === index;
              return (
                <button
                  key={`${pt.time}-${pt.location}`}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setIndex(i);
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    isCurrent
                      ? 'border-cyan-400/50 bg-cyan-500/15'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-white">{pt.location}</span>
                    <span className="text-emerald-300">{pt.speed} km/h</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {pt.time} · {pt.note}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}