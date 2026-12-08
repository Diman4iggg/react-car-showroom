const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema(
  {
    car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    unitPriceKopecks: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    unitCostKopecks: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
    soldAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sale', saleSchema);
