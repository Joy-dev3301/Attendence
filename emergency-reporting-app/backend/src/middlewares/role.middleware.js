// Usage: router.get('/admin-only', requireAuth, checkRole(['admin']), handler)
// Must run AFTER requireAuth, since it reads req.user set by that middleware.
function checkRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to do this' });
    }
    next();
  };
}

module.exports = { checkRole };
