const { randomBytes, createHash } = require('node:crypto');
const mongoose = require('mongoose');

const Session = mongoose.model('Session', new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}));

const cookieName = 'car_showroom_session';
const maxAge = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production' || process.env.APP_ORIGIN?.startsWith('https://'),
};

function tokenHash(req) {
  const match = req.get('cookie')?.match(/(?:^|;\s*)car_showroom_session=([a-f0-9]{64})(?=;|$)/);
  return match && createHash('sha256').update(match[1]).digest('hex');
}

async function destroySession(req, res) {
  const hash = tokenHash(req);
  if (hash) await Session.deleteOne({ tokenHash: hash });
  res.clearCookie(cookieName, cookieOptions);
}

async function startSession(req, res, user) {
  await destroySession(req, res);
  const token = randomBytes(32).toString('hex');
  await Session.create({
    tokenHash: createHash('sha256').update(token).digest('hex'),
    user: user._id,
    expiresAt: new Date(Date.now() + maxAge),
  });
  res.cookie(cookieName, token, { ...cookieOptions, maxAge });
}

async function requireUser(req, res, next) {
  const hash = tokenHash(req);
  const session = hash && await Session.findOne({
    tokenHash: hash,
    expiresAt: { $gt: new Date() },
  }).populate('user');
  if (!session?.user) return res.status(401).json({ error: 'Войдите в аккаунт.' });
  req.user = session.user;
  next();
}

module.exports = { Session, requireUser, startSession, destroySession };
