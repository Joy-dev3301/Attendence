require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const passport = require('./config/passport');

const app = express();

// --- Global middleware ---
app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(passport.initialize());

// --- Health check (confirms the server + env are wired correctly) ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'emergency-reporting-backend' });
});

// --- Feature routes ---
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/reports', require('./routes/report.routes'));
app.use('/api/directory', require('./routes/directory.routes'));
app.use('/api/emergency-requests', require('./routes/emergencyRequest.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/locations', require('./routes/location.routes'));
app.use('/api/analytics', require('./routes/analytics.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/blood-requests', require('./routes/bloodRequest.routes'));
app.use('/api/blood-donations', require('./routes/bloodDonation.routes'));
app.use('/api/rewards', require('./routes/reward.routes'));

// --- 404 + error handling ---
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
