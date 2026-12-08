const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  login: {
    type: String,
    trim: true,
    lowercase: true,
    match: /^[a-z0-9][a-z0-9_.-]{2,31}$/,
    unique: true,
    sparse: true,
  },
  passwordHash: { type: String, select: false },
  googleSubject: { type: String, unique: true, sparse: true, select: false },
  name: { type: String, trim: true, maxlength: 120, required: true },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
