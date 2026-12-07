const express = require('express');
const mongoose = require('mongoose');

const app = express();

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

  app.listen(3000, '127.0.0.1', () => {
    console.log('Server: http://127.0.0.1:3000');
  });
}

start().catch((error) => {
  console.error('Ошибка подключения к MongoDB:', error.message);
  process.exitCode = 1;
});