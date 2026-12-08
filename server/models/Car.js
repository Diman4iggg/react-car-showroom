const mongoose = require('mongoose');

const carSchema = new mongoose.Schema(
  {
    brand: { type: String, required: true, trim: true, maxlength: 100 },
    model: { type: String, required: true, trim: true, maxlength: 150 },
    year: { type: Number, required: true, min: 1900, validate: Number.isInteger },
    price: { type: Number, required: true, min: 1 },
    stock: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    color: { type: String, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 2000 },
    fuel: {
      type: String,
      required: true,
      enum: ['petrol', 'diesel', 'electric', 'hybrid'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Car', carSchema);
