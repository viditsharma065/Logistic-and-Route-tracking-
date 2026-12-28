const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    vehicleId: { type: String, required: true, unique: true },
    driverName: { type: String, required: true },
    route: { type: String, default: 'Ludhiana → Mohali → Chandigarh' },
    status: {
      type: String,
      enum: ['active', 'idle', 'delayed', 'offline'],
      default: 'active',
    },
    speed: { type: Number, default: 0 }, // km/h
    fuelLevel: { type: Number, default: 100 }, // %
    etaMinutes: { type: Number, default: 0 },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
  },
  { timestamps: true }
);

// Geospatial index for fast radius / geofencing queries
vehicleSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Vehicle', vehicleSchema);