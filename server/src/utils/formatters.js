/**
 * Formats a populated User document or ObjectId into a safe summary without sensitive fields.
 * @param {object|import("mongoose").Types.ObjectId|null} user
 * @param {object} [options]
 * @param {boolean} [options.includeActive]
 * @returns {object|import("mongoose").Types.ObjectId|null}
 */
const formatUserSummary = (user, { includeActive = false } = {}) => {
  if (!user) return null;
  if (typeof user === "object" && user._id) {
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      ...(includeActive && user.isActive !== undefined
        ? { isActive: user.isActive }
        : {}),
    };
  }
  return user;
};

module.exports = {
  formatUserSummary,
};
