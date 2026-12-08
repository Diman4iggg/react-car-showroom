const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const deriveKey = promisify(scrypt);
const options = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, 64, options);
  return salt + ':' + key.toString('hex');
}

async function verifyPassword(password, hash) {
  const [salt, encodedKey] = (hash ?? ('0'.repeat(32) + ':' + '0'.repeat(128))).split(':');
  const storedKey = Buffer.from(encodedKey, 'hex');
  const key = await deriveKey(password, salt, 64, options);
  return timingSafeEqual(storedKey, key) && Boolean(hash);
}

module.exports = { hashPassword, verifyPassword };
