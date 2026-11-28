const crypto = require('crypto');

// e.g. "SOS-7F3A9C" - short enough to read over the phone, random enough
// that collisions are effectively impossible for a capstone-scale dataset.
function generateTrackingCode() {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SOS-${random}`;
}

module.exports = { generateTrackingCode };
