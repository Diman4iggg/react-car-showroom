const express = require('express');
const { Car, Client, TestDrive } = require('../models');
const requireSameOrigin = require('../auth/origin');
const { requireUser } = require('../auth/sessions');

const router = express.Router({ mergeParams: true });
const appointmentHoursUtc = [7, 9, 11, 13];

function upcomingSlots(now = new Date()) {
  const slots = [];
  for (let offset = 0; offset < 7; offset += 1) {
    for (const hour of appointmentHoursUtc) {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset, hour));
      if (start > now && start.getUTCDay() !== 0) slots.push(start);
    }
  }
  return slots;
}

router.get('/slots', requireUser, async (req, res) => {
  const car = await Car.findById(req.params.id).select('stock').lean();
  if (!car) return res.status(404).json({ error: 'Автомобиль не найден.' });

  const slots = car.stock > 0 ? upcomingSlots() : [];
  const bookings = await TestDrive.find({
    car: car._id,
    status: 'booked',
    startsAt: { $in: slots },
  }).distinct('startsAt');
  const reserved = new Set(bookings.map((date) => date.getTime()));
  res.set('Cache-Control', 'no-store');
  res.json({ slots: slots.filter((date) => !reserved.has(date.getTime())) });
});

router.post('/', requireSameOrigin, requireUser, express.json({ limit: '4kb' }), async (req, res) => {
  const { startsAt, firstName, lastName, phone, email } = req.body ?? {};
  const slot = upcomingSlots().find((date) => date.toISOString() === startsAt);
  if (!slot || [firstName, lastName, phone, email].some((value) => typeof value !== 'string')) {
    return res.status(400).json({ error: 'Выберите время и заполните контактные данные.' });
  }

  const car = await Car.findById(req.params.id).select('stock').lean();
  if (!car) return res.status(404).json({ error: 'Автомобиль не найден.' });
  if (car.stock < 1) return res.status(409).json({ error: 'Автомобиль сейчас недоступен для тест-драйва.' });

  const reservation = { car: car._id, startsAt: slot, status: 'booked' };
  if (await TestDrive.exists(reservation)) {
    return res.status(409).json({ error: 'Это время уже занято. Выберите другое.' });
  }

  const contact = { firstName, lastName, phone, email };
  const account = req.user._id;
  const client = await Client.findOneAndUpdate({ account }, { $set: contact }, {
    upsert: true,
    returnDocument: 'after',
    runValidators: true,
  });

  try {
    const booking = await TestDrive.create({ ...reservation, client: client._id });
    res.status(201).json({ id: booking.id, startsAt: booking.startsAt, status: booking.status });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'Это время уже занято. Выберите другое.' });
    }
    throw error;
  }
});

module.exports = router;
