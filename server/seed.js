const mongoose = require('mongoose');
const Car = require('./models/Car');

const cars = [
  { brand: 'Toyota', model: 'Camry', year: 2023, price: 125000, stock: 2, fuel: 'petrol' },
  { brand: 'BMW', model: 'X5', year: 2024, price: 310000, stock: 1, fuel: 'diesel' },
  { brand: 'Geely', model: 'Coolray', year: 2023, price: 89000, stock: 2, fuel: 'petrol' },
  { brand: 'Tesla', model: 'Model 3', year: 2024, price: 180000, stock: 0, fuel: 'electric' },
  { brand: 'Volkswagen', model: 'Golf', year: 2022, price: 78000, stock: 4, fuel: 'petrol' },
  { brand: 'Hyundai', model: 'Tucson', year: 2024, price: 118000, stock: 2, fuel: 'hybrid' },
  { brand: 'Kia', model: 'Sportage', year: 2024, price: 109000, stock: 3, fuel: 'petrol' },
  { brand: 'Skoda', model: 'Octavia', year: 2023, price: 98000, stock: 2, fuel: 'petrol' },
  { brand: 'Toyota', model: 'RAV4', year: 2024, price: 145000, stock: 1, fuel: 'hybrid' },
  { brand: 'Volkswagen', model: 'ID.4', year: 2024, price: 139000, stock: 2, fuel: 'electric' },
];

async function seed() {
  await mongoose.connect('mongodb://127.0.0.1:27017/car_showroom', {
    serverSelectionTimeoutMS: 5000,
  });

  try {
    for (const car of cars) {
      const { brand, model, year } = car;

      if (!(await Car.exists({ brand, model, year }))) {
        await Car.create(car);
      }
    }

    console.log(`Автомобилей в базе: ${await Car.countDocuments()}`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});