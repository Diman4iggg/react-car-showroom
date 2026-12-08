const express = require('express');
const mongoose = require('mongoose');
const models = require('./models');

const app = express();
app.use('/api/auth', require('./auth/routes'));
app.use('/api/cars', require('./routes/cars'));
app.use('/api/advisor', require('./routes/advisor'));

app.get('/api/health', async (req, res) => {
  try {
    await mongoose.connection.db.command({ ping: 1 });
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

async function start() {
  await mongoose.connect('mongodb://127.0.0.1:27017/car_showroom', {
    serverSelectionTimeoutMS: 5000,
  });
  await Promise.all(Object.values(models).map((model) => model.init()));

  app.listen(3000, '127.0.0.1', () => {
    console.log('Server: http://127.0.0.1:3000');
  });
}

start().catch(async (error) => {
  console.error('Ошибка запуска сервера:', error.message);
  process.exitCode = 1;
  await mongoose.disconnect();
});
