
const mongoose = require('mongoose');

const routeHistorySchema = new mongoose.Schema({
  vehicleId: { type: String, required: true, index: true },
  speed: { type: Number, default: 0 },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  recordedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('RouteHistory', routeHistorySchema);