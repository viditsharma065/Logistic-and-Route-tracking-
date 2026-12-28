import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Layers } from 'lucide-react';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const createVehicleIcon = (status) =>
  L.divIcon({
    className: 'custom-vehicle-marker',
    html: `<div style="width:18px;height:18px;border-radius:50%;background:${
      status === 'active' ? '#10b981' : status === 'delayed' ? '#f59e0b' : '#64748b'
    };border:3px solid #0f172a;box-shadow:0 0 12px ${
      status === 'active' ? '#10b981' : '#f59e0b'
    };"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

const OSM_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

const TILE_LAYERS = {
  dark: { label: 'Dark', url: OSM_URL, filtered: true },
  street: { label: 'Street', url: OSM_URL, filtered: false },
  satellite: { label: 'Satellite', url: SATELLITE_URL, filtered: false },
};

function RecenterControl({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 12, { duration: 1 });
    }
  }, [center, map]);
  return null;
}

export default function LiveMap({ vehicles = [], selectedVehicle = null }) {
  const [layerKey, setLayerKey] = useState('dark');
  const [focus, setFocus] = useState(null);
  const defaultCenter = [30.7333, 76.7794];
  const activeLayer = TILE_LAYERS[layerKey];

  useEffect(() => {
    const styleId = 'velotrack-leaflet-dark-filter';
    let el = document.getElementById(styleId);
    if (!el) {
      el = document.createElement('style');
      el.id = styleId;
      el.textContent =
        '.velotrack-dark-tiles .leaflet-tile-pane { filter: invert(100%) hue-rotate(180deg) brightness(90%) contrast(90%); }';
      document.head.appendChild(el);
    }
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950">
      <div
        style={{ zIndex: 1000 }}
        className="absolute right-3 top-3 flex items-center gap-2"
      >
        <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 p-1 backdrop-blur">
          <Layers className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
          {Object.entries(TILE_LAYERS).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLayerKey(key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                layerKey === key
                  ? 'bg-sky-500 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setFocus([...defaultCenter])}
          title="Recenter Map"
          className="rounded-lg border border-slate-700 bg-slate-900/90 p-2 text-slate-200 backdrop-blur hover:bg-slate-800"
        >
          <Crosshair className="h-4 w-4" />
        </button>
      </div>

      <MapContainer
        center={defaultCenter}
        zoom={12}
        className={`h-full w-full ${activeLayer.filtered ? 'velotrack-dark-tiles' : ''}`}
        zoomControl={true}
      >
        <TileLayer
          key={layerKey}
          url={activeLayer.url}
          attribution="&copy; OpenStreetMap contributors"
        />

        <RecenterControl
          center={selectedVehicle ? [selectedVehicle.lat, selectedVehicle.lng] : focus}
        />

        {vehicles.map((v) => (
          <div key={v.id}>
            {v.route && v.route.length > 1 && (
              <Polyline
                positions={v.route}
                pathOptions={{ color: '#38bdf8', weight: 3, dashArray: '6, 8' }}
              />
            )}
            <Marker position={[v.lat, v.lng]} icon={createVehicleIcon(v.status)}>
              <Popup>
                <div style={{ minWidth: 160, color: '#0f172a' }}>
                  <p className="font-bold">{v.name}</p>
                  <p className="text-xs" style={{ color: '#475569' }}>
                    Driver: {v.driver}
                  </p>
                  <div className="mt-1.5 flex justify-between text-xs font-medium">
                    <span>Speed: {v.speed} km/h</span>
                    <span className="capitalize" style={{ color: '#047857' }}>
                      {v.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs" style={{ color: '#64748b' }}>
                    ETA: {v.eta}
                  </p>
                </div>
              </Popup>
            </Marker>
          </div>
        ))}
      </MapContainer>
    </div>
  );
}