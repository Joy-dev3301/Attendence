const bcrypt = require('bcrypt');
const User = require('../models/user.model');

const authService = {
  // Called from the Google OAuth callback. Looks the user up by Google ID
  // first (returning user), falls back to email (in case an account already
  // exists), and creates a brand-new Citizen account otherwise.
  async findOrCreateGoogleUser(profile) {
    const googleId = profile.id;
    const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
    const name = profile.displayName || 'Citizen';
    const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;

    let user = await User.findByGoogleId(googleId);
    if (user) return user;

    if (email) {
      user = await User.findByEmail(email);
      if (user) return user;
    }

    return User.createCitizenFromGoogle({ googleId, name, email, profilePicture });
  },

  // Used by the Staff/Admin email+password login endpoint.
  async verifyCredentials(email, plainPassword) {
    const user = await User.findByEmail(email);
    if (!user || !user.password_hash) return null;
    if (user.status !== 'active') return null;

    const matches = await bcrypt.compare(plainPassword, user.password_hash);
    return matches ? user : null;
  },

  async hashPassword(plainPassword) {
    return bcrypt.hash(plainPassword, 10);
  }
};

module.exports = authService;
