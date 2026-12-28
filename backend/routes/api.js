const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Vehicle = require('../models/vehicle');
const RouteHistory = require('../models/routeHistory');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'velotrack_super_secret_2026';

router.post('/auth/login', (req, res) => {
  const email = req.body?.email || 'admin@velotrack.io';
  const role = req.body?.role || 'admin';
  const token = jwt.sign({ email, role }, JWT_SECRET, { expiresIn: '24h' });
  res.json({
    token,
    user: {
      email,
      role,
      name: role === 'admin' ? 'Dispatch Admin' : 'Fleet Driver',
    },
  });
});

router.get('/vehicles', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  try {
    const vehicles = await Vehicle.find().sort({ updatedAt: -1 });
    return res.json(vehicles);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/vehicles', async (req, res) => {
  const { vehicleId, driverName, lng = 75.8573, lat = 30.901, route } = req.body || {};
  if (!vehicleId || !driverName) {
    return res.status(400).json({ error: 'vehicleId and driverName are required' });
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(201).json({
      vehicleId,
      driverName,
      route: route || 'Ludhiana -> Mohali -> Chandigarh',
      status: 'active',
      location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
    });
  }
  try {
    const vehicle = await Vehicle.findOneAndUpdate(
      { vehicleId },
      {
        vehicleId,
        driverName,
        route: route || 'Ludhiana -> Mohali -> Chandigarh',
        status: 'active',
        location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
      },
      { upsert: true, new: true }
    );
    return res.status(201).json(vehicle);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.get('/vehicles/geofence', async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  try {
    const lng = parseFloat(req.query.lng);
    const lat = parseFloat(req.query.lat);
    const radiusKm = parseFloat(req.query.radiusKm || '15');
    const vehicles = await Vehicle.find({
      location: {
        $geoWithin: {
          $centerSphere: [[lng, lat], radiusKm / 6378.1],
        },
      },
    });
    return res.json(vehicles);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.get('/history/:vehicleId', async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  try {
    const logs = await RouteHistory.find({ vehicleId: req.params.vehicleId })
      .sort({ recordedAt: 1 })
      .limit(200);
    return res.json(logs);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;