const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';

// In-memory cache configured with 60-second TTL
const appCache = new NodeCache({ stdTTL: 60 });

module.exports = {
  appCache,
  DOCTORS_CACHE_KEY,
};
