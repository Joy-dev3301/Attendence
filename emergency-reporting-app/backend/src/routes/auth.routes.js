const express = require('express');
const passport = require('passport');
const router = express.Router();

const authController = require('../controllers/auth.controller');
const userController = require('../controllers/user.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

// --- Citizen login: Google OAuth 2.0 ---
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login-failed' }),
  authController.googleCallback
);

// --- Staff & Admin login: email + password ---
router.post('/login', authController.login);

// --- Current user profile ---
router.get('/me', requireAuth, authController.me);
router.patch('/complete-profile', requireAuth, authController.completeProfile);
router.patch('/donor-profile', requireAuth, checkRole(['citizen']), authController.updateDonorProfile);

// --- Admin-only: create a Staff account (Staff never self-register) ---
router.post('/staff', requireAuth, checkRole(['admin']), userController.createStaff);

module.exports = router;
