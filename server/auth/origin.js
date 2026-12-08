const appOrigin = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN).origin : null;

function requireSameOrigin(req, res, next) {
  const origin = req.get('origin');
  const host = req.get('host');
  const expectedOrigin = appOrigin || (
    process.env.NODE_ENV !== 'production' && /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(host ?? '')
      ? 'http://' + host
      : null
  );

  if (!expectedOrigin || origin !== expectedOrigin) {
    return res.status(403).json({ error: 'Запрос с неизвестного сайта.' });
  }
  next();
}

module.exports = requireSameOrigin;
