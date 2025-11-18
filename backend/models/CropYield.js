const mongoose = require('mongoose');

const cropYieldSchema = new mongoose.Schema({
  crop: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  year: {
    type: Number,
    required: true,
    index: true
  },
  season: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  state: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  area: {
    type: Number,
    required: true
  },
  production: {
    type: Number,
    required: true
  },
  fertilizer: {
    type: Number,
    default: 0
  },
  pesticide: {
    type: Number,
    default: 0
  },
  yield: {
    type: Number,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound indexes for efficient queries
cropYieldSchema.index({ crop: 1, year: 1, state: 1 });
cropYieldSchema.index({ state: 1, season: 1 });
cropYieldSchema.index({ year: 1, season: 1 });

module.exports = mongoose.model('CropYield', cropYieldSchema);

