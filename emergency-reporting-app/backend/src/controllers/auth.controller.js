const { signToken } = require('../utils/jwt');
const authService = require('../services/auth.service');
const User = require('../models/user.model');

const authController = {
  // GET /api/auth/google/callback
  // Passport has already attached the found/created user to req.user by now.
  googleCallback(req, res) {
    const token = signToken(req.user);
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    // The frontend reads the token from the URL and stores it (e.g. localStorage).
    res.redirect(`${clientUrl}/oauth-callback?token=${token}`);
  },

  // POST /api/auth/login  { email, password }  -- Staff & Admin only
  async login(req, res) {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await authService.verifyCredentials(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  },

  // GET /api/auth/me  -- returns the current user's profile
  async me(req, res) {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profilePicture: user.profile_picture,
      preferredLanguage: user.preferred_language
    });
  },

  // PATCH /api/auth/complete-profile  { phone }
  // Google doesn't provide a phone number, so a first-time Citizen sets it here.
  async completeProfile(req, res) {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone number is required' });

    const user = await User.updatePhone(req.user.id, phone);
    res.json({ id: user.id, phone: user.phone });
  },

  // PATCH /api/auth/donor-profile  { bloodGroup, isAvailableDonor }
  async updateDonorProfile(req, res) {
    const { bloodGroup, isAvailableDonor } = req.body;
    const VALID_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    if (bloodGroup && !VALID_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({ error: 'Invalid blood group' });
    }
    const user = await User.updateDonorProfile(req.user.id, { bloodGroup, isAvailableDonor });
    res.json({
      id: user.id, bloodGroup: user.blood_group,
      isAvailableDonor: !!user.is_available_donor,
      lastDonationDate: user.last_donation_date
    });
  }
};

module.exports = authController;
