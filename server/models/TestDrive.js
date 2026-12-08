const mongoose = require('mongoose');

const testDriveSchema = new mongoose.Schema(
  {
    car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    startsAt: { type: Date, required: true },
    status: {
      type: String,
      required: true,
      enum: ['booked', 'completed', 'cancelled'],
      default: 'booked',
    },
  },
  { timestamps: true }
);

testDriveSchema.index(
  { car: 1, startsAt: 1 },
  { unique: true, partialFilterExpression: { status: 'booked' } }
);

module.exports = mongoose.model('TestDrive', testDriveSchema);
