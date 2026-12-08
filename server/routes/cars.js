const express = require('express');
const mongoose = require('mongoose');
const { Car, Sale, TestDrive } = require('../models');
const requireSameOrigin = require('../auth/origin');
const { requireUser } = require('../auth/sessions');

const router = express.Router();
const defaultSort = { brand: 1, model: 1, _id: 1 };
const sorts = new Map([
  ['name', defaultSort],
  ['price-asc', { price: 1, ...defaultSort }],
  ['price-desc', { price: -1, ...defaultSort }],
  ['year-desc', { year: -1, ...defaultSort }],
]);
const parseJson = express.json({ limit: '16kb' });

function validateCar(req, res, next) {
  const { brand, model, year, price, stock, fuel, color = '', description = '' } = req.body ?? {};
  const textFields = [brand, model, fuel, color, description];
  if (textFields.some((value) => typeof value !== 'string')
      || !Number.isSafeInteger(year) || !Number.isFinite(price) || !Number.isSafeInteger(stock)) {
    return res.status(400).json({ error: 'Заполните текстовые и числовые поля автомобиля.' });
  }

  res.locals.car = { brand, model, year, price, stock, fuel, color, description };
  next();
}

router.param('id', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: 'Некорректный ID автомобиля.' });
  }
  next();
});

router.use('/:id/test-drives', require('./testDrives'));

router.get('/', async (req, res) => {
  const { q = '', sort = 'name' } = req.query;
  if (typeof q !== 'string' || q.length > 80 || !sorts.has(sort)) {
    return res.status(400).json({ error: 'Некорректные параметры поиска или сортировки.' });
  }

  const terms = q.trim().split(/\s+/).filter(Boolean);
  const matches = terms.map((term) => {
    const pattern = new RegExp(term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'), 'i');
    return { $or: [{ brand: pattern }, { model: pattern }] };
  });
  const cars = await Car.find(matches.length ? { $and: matches } : {})
    .sort(sorts.get(sort))
    .lean();
  res.json(cars);
});

router.get('/:id', async (req, res) => {
  const car = await Car.findById(req.params.id).lean();
  if (!car) return res.status(404).json({ error: 'Автомобиль не найден.' });
  res.json(car);
});

router.post('/', requireSameOrigin, requireUser, parseJson, validateCar, async (_req, res) => {
  const car = await Car.create(res.locals.car);
  res.status(201).location('/api/cars/' + car.id).json(car);
});

router.put('/:id', requireSameOrigin, requireUser, parseJson, validateCar, async (req, res) => {
  const car = await Car.findByIdAndUpdate(req.params.id, res.locals.car, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!car) return res.status(404).json({ error: 'Автомобиль не найден.' });
  res.json(car);
});

router.delete('/:id', requireSameOrigin, requireUser, async (req, res) => {
  const id = req.params.id;
  const [sale, testDrive] = await Promise.all([
    Sale.exists({ car: id }),
    TestDrive.exists({ car: id }),
  ]);
  if (sale || testDrive) {
    return res.status(409).json({ error: 'У машины есть продажи или записи на тест-драйв.' });
  }

  const car = await Car.findByIdAndDelete(id);
  if (!car) return res.status(404).json({ error: 'Автомобиль не найден.' });
  res.status(204).end();
});

router.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ error: 'Проверьте поля: ' + Object.keys(error.errors).join(', ') + '.' });
  }
  if (error.status === 400) return res.status(400).json({ error: 'Некорректный запрос.' });
  if (error.status === 413) return res.status(413).json({ error: 'Запрос слишком большой.' });
  console.error('Catalog error:', error.name);
  res.status(500).json({ error: 'Не удалось выполнить операцию с каталогом.' });
});

module.exports = router;
