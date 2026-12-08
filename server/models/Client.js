const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema(
  {
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 25,
      match: /^\+?(?=(?:\D*\d){7,15}\D*$)\d[\d ()-]*$/,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    city: { type: String, trim: true, maxlength: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Client', clientSchema);
