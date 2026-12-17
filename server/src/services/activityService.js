const Activity = require("../models/Activity");

/**
 * Persists an audit activity entry for a project.
 * @param {object} params
 * @param {import("mongoose").Types.ObjectId|string} params.project
 * @param {import("mongoose").Types.ObjectId|string|null} [params.issue]
 * @param {import("mongoose").Types.ObjectId|string} params.actor
 * @param {string} params.action
 * @param {object} [params.details]
 * @param {import("mongoose").ClientSession|null} [params.session]
 * @returns {Promise<import("mongoose").Document>}
 */
const recordActivity = async ({
  project,
  issue = null,
  actor,
  action,
  details = {},
  session = null,
}) => {
  const activity = new Activity({
    project,
    issue,
    actor,
    action,
    details,
  });

  return activity.save(session ? { session } : undefined);
};

module.exports = {
  recordActivity,
};
