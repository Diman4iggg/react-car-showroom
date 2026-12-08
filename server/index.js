const express = require('express');
const mongoose = require('mongoose');
const models = require('./models');
const { Car } = models;

const app = express();
app.use('/api/auth', require('./auth/routes'));

app.get('/api/health', async (req, res) => {
  try {
    await mongoose.connection.db.command({ ping: 1 });
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.get('/api/cars', async (req, res) => {
  try {
    const cars = await Car.find().sort({ brand: 1, model: 1 }).lean();
    res.json(cars);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ error: 'Не удалось загрузить каталог' });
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
