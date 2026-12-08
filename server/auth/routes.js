const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { OAuth2Client } = require('google-auth-library');
const User = require('./User');
const { hashPassword, verifyPassword } = require('./password');
const { Session, requireUser, startSession, destroySession } = require('./sessions');

const router = express.Router();
const appOrigin = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN).origin : null;
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;
const google = new OAuth2Client();
const attempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Слишком много попыток. Попробуйте позже.' },
});

function isAllowedOrigin(req) {
  const origin = req.get('origin');
  if (appOrigin || process.env.NODE_ENV === 'production') {
    return Boolean(appOrigin) && origin === appOrigin;
  }

  const host = req.get('host');
  return /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(host ?? '')
    && origin === 'http://' + host;
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method === 'POST' && !isAllowedOrigin(req)) {
    return res.status(403).json({ error: 'Запрос с неизвестного сайта.' });
  }
  next();
});
router.use(express.json({ limit: '16kb' }));

function publicUser(user) {
  return { id: user.id, name: user.name, login: user.login ?? null };
}

function credentials(body) {
  const login = typeof body?.login === 'string' ? body.login.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  return { login, password };
}

router.get('/config', (_req, res) => res.json({ googleClientId }));
router.get('/me', requireUser, (req, res) => res.json({ user: publicUser(req.user) }));

router.post('/register', attempts, async (req, res) => {
  const { login, password } = credentials(req.body);
  if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(login) || password.length < 12 || password.length > 128) {
    return res.status(400).json({ error: 'Укажите логин из 3–32 латинских букв, цифр или знаков ._- и пароль из 12–128 символов.' });
  }

  await User.init();
  let user;
  try {
    user = await User.create({ login, name: login, passwordHash: await hashPassword(password) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Этот логин уже занят.' });
    throw error;
  }

  await startSession(req, res, user);
  res.status(201).json({ user: publicUser(user) });
});

router.post('/login', attempts, async (req, res) => {
  const { login, password } = credentials(req.body);
  if (!login || login.length > 32 || !password || password.length > 128) {
    return res.status(400).json({ error: 'Проверьте логин и пароль.' });
  }

  const user = await User.findOne({ login }).select('+passwordHash');
  if (!(await verifyPassword(password, user?.passwordHash))) {
    return res.status(401).json({ error: 'Неверный логин или пароль.' });
  }

  await startSession(req, res, user);
  res.json({ user: publicUser(user) });
});

router.post('/google', attempts, async (req, res) => {
  if (!googleClientId) return res.status(503).json({ error: 'Вход через Google пока не настроен.' });
  const credential = req.body?.credential;
  if (typeof credential !== 'string' || !credential.trim()) {
    return res.status(400).json({ error: 'Отсутствует токен Google.' });
  }

  let profile;
  try {
    const ticket = await google.verifyIdToken({ idToken: credential, audience: googleClientId });
    profile = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: 'Не удалось подтвердить вход через Google.' });
  }
  if (!profile?.sub) return res.status(401).json({ error: 'Не удалось определить аккаунт Google.' });

  await User.init();
  const user = await User.findOneAndUpdate(
    { googleSubject: profile.sub },
    { $setOnInsert: { name: profile.name?.trim().slice(0, 120) || 'Пользователь Google' } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  await startSession(req, res, user);
  res.json({ user: publicUser(user) });
});

router.post('/logout', async (req, res) => {
  await destroySession(req, res);
  res.status(204).end();
});

router.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status === 400) return res.status(400).json({ error: 'Некорректный запрос.' });
  if (error.status === 413) return res.status(413).json({ error: 'Запрос слишком большой.' });
  console.error('Auth error:', error.name);
  res.status(500).json({ error: 'Ошибка сервера при входе.' });
});

module.exports = router;
