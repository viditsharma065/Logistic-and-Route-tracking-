import { useState } from 'react';
import { Send, CheckCircle2, Clock } from 'lucide-react';

const INITIAL_JOBS = [
  { id: 'DSP-401', unit: 'Velo Hauler 01', corridor: 'Mohali → Chandigarh IT Park', priority: 'High', status: 'In Transit' },
  { id: 'DSP-402', unit: 'Apex Express 04', corridor: 'Zirakpur Hub → Panchkula', priority: 'Medium', status: 'Delayed' },
  { id: 'DSP-403', unit: 'NorthGrid Van 09', corridor: 'Kharar → Sector 17', priority: 'Normal', status: 'Queued' },
];

export default function Dispatch() {
  const [jobs, setJobs] = useState(INITIAL_JOBS);
  const [unit, setUnit] = useState('Velo Hauler 01');
  const [corridor, setCorridor] = useState('');
  const [priority, setPriority] = useState('High');

  const handleAssign = (e) => {
    e.preventDefault();
    if (!corridor.trim()) return;
    setJobs((prev) => [
      {
        id: `DSP-${Math.floor(500 + Math.random() * 499)}`,
        unit,
        corridor: corridor.trim(),
        priority,
        status: 'Dispatched',
      },
      ...prev,
    ]);
    setCorridor('');
  };

  return (
    <div className="space-y-4 p-4 text-slate-100">
      <div>
        <h1 className="text-xl font-bold text-white">Dispatch Center</h1>
        <p className="text-xs text-slate-400">Assign active vehicles to corridors and manage queue priorities.</p>
      </div>

      <form
        onSubmit={handleAssign}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 md:grid-cols-4"
      >
        <select
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        >
          <option>Velo Hauler 01</option>
          <option>Apex Express 04</option>
          <option>NorthGrid Van 09</option>
        </select>

        <input
          type="text"
          value={corridor}
          onChange={(e) => setCorridor(e.target.value)}
          placeholder="Destination corridor (e.g. Una → Mohali)"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white md:col-span-2"
        />

        <div className="flex gap-2">
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
          >
            <option>High</option>
            <option>Medium</option>
            <option>Normal</option>
          </select>
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-400"
          >
            <Send className="h-4 w-4" />
            <span>Assign</span>
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4"
          >
            <div>
              <p className="text-sm font-semibold text-white">
                {job.id} · {job.unit}
              </p>
              <p className="text-xs text-slate-400">{job.corridor}</p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-slate-800 px-2.5 py-1 text-slate-200">
                {job.priority}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-300">
                {job.status === 'Delayed' ? <Clock className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                {job.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}