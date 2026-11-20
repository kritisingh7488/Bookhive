/**
 * Role-Based Access Control (RBAC) & Ownership Verification Middleware
 */

/**
 * Enforce that the authenticated user possesses one of the allowed roles
 * Must be preceded by authenticateUser middleware
 * @param  {...string} allowedRoles - e.g. 'author', 'admin'
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before checking permissions.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: role '${req.user.role}' is not authorized to access this resource.`,
      });
    }

    next();
  };
};

/**
 * Check if the authenticated user is the owner of a resource or has admin privileges
 * @param {object} user - The req.user document
 * @param {string|object} resourceOwnerId - The user ID associated with the resource
 * @returns {boolean}
 */
export const isOwnerOrAdmin = (user, resourceOwnerId) => {
  if (!user || !resourceOwnerId) return false;
  if (user.role === 'admin') return true;
  return user._id.toString() === resourceOwnerId.toString();
};

/**
 * Express middleware to verify ownership of a user-specific resource
 * @param {Function} getOwnerIdFn - A function (req) => ownerId
 */
export const requireOwnership = (getOwnerIdFn) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const ownerId = getOwnerIdFn(req);
    if (!isOwnerOrAdmin(req.user, ownerId)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to modify or access this private resource.',
      });
    }

    next();
  };
};
