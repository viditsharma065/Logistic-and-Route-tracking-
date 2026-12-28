require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const apiRoutes = require('./routes/api');
const Vehicle = require('./models/vehicle');
const RouteHistory = require('./models/routeHistory');

const app = express();
const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const io = new Server(server, {
  cors: { origin: CLIENT_URL, methods: ['GET', 'POST'] },
});

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());
app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api', apiRoutes);

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/velotrack3d';
mongoose
  .connect(MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.log('MongoDB connection warning:', err.message));

// Ludhiana -> Samrala -> Morinda -> Mohali -> Chandigarh corridor
const corridor = [
  [30.901, 75.8573],
  [30.838, 76.195],
  [30.79, 76.495],
  [30.7046, 76.7179],
  [30.7333, 76.7794],
];

let fleetState = [
  { vehicleId: 'PB-10-VT-101', driverName: 'Harpreet Singh', lat: 30.901, lng: 75.8573, speed: 68, fuelLevel: 84, status: 'active', idx: 0, progress: 0 },
  { vehicleId: 'PB-65-VT-204', driverName: 'Aman Verma', lat: 30.838, lng: 76.195, speed: 54, fuelLevel: 62, status: 'active', idx: 1, progress: 0.4 },
  { vehicleId: 'CH-01-VT-309', driverName: 'Rohan Mehta', lat: 30.7046, lng: 76.7179, speed: 0, fuelLevel: 91, status: 'idle', idx: 3, progress: 0 },
];

io.on('connection', (socket) => {
  socket.emit('fleet:update', fleetState);

  socket.on('driver:location', async (data = {}) => {
    const { vehicleId, lat, lng, speed = 0 } = data;
    if (!vehicleId || typeof lat !== 'number' || typeof lng !== 'number') return;

    const target = fleetState.find((v) => v.vehicleId === vehicleId);
    if (target) {
      target.lat = lat;
      target.lng = lng;
      target.speed = speed;
      target.status = speed > 5 ? 'active' : 'idle';
    }
    io.emit('fleet:update', fleetState);

    if (mongoose.connection.readyState === 1) {
      try {
        await Vehicle.findOneAndUpdate(
          { vehicleId },
          { speed, location: { type: 'Point', coordinates: [lng, lat] } },
          { upsert: true }
        );
        await RouteHistory.create({
          vehicleId,
          speed,
          location: { type: 'Point', coordinates: [lng, lat] },
        });
      } catch (_) {}
    }
  });
});

setInterval(() => {
  fleetState = fleetState.map((v) => {
    if (v.status !== 'active') return v;
    const nextIdx = (v.idx + 1) % corridor.length;
    const [lat1, lng1] = corridor[v.idx];
    const [lat2, lng2] = corridor[nextIdx];
    let progress = v.progress + 0.08;
    let idx = v.idx;
    if (progress >= 1) {
      progress = 0;
      idx = nextIdx;
    }
    return {
      ...v,
      idx,
      progress,
      lat: lat1 + (lat2 - lat1) * progress,
      lng: lng1 + (lng2 - lng1) * progress,
      speed: Math.max(40, Math.min(82, v.speed + Math.floor(Math.random() * 5 - 2))),
    };
  });
  io.emit('fleet:update', fleetState);
}, 2000);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`VeloTrack Backend running on http://localhost:${PORT}`));