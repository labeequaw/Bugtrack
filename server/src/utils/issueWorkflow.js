const { AppError } = require("./errors");

const ISSUE_TYPES = ["bug", "feature", "task"];
const ISSUE_STATUSES = ["open", "in_progress", "in_review", "resolved"];
const ISSUE_LEVELS = ["low", "medium", "high", "critical"];

const ALLOWED_STATUS_TRANSITIONS = {
  open: ["in_progress"],
  in_progress: ["in_review"],
  in_review: ["resolved", "in_progress"],
  resolved: [],
};

const REVIEW_ONLY_SOURCE_STATUS = "in_review";
const REVIEW_ROLES = ["admin", "tester"];

/**
 * Normalizes and validates an enum string field.
 * @param {unknown} rawValue
 * @param {string[]} allowedValues
 * @param {string} fieldName
 * @returns {string}
 */
const parseEnumField = (rawValue, allowedValues, fieldName) => {
  if (typeof rawValue !== "string") {
    throw new AppError(
      400,
      `${fieldName} must be one of: ${allowedValues.join(", ")}.`
    );
  }

  const normalized = rawValue.trim().toLowerCase();
  if (!allowedValues.includes(normalized)) {
    throw new AppError(
      400,
      `${fieldName} must be one of: ${allowedValues.join(", ")}.`
    );
  }

  return normalized;
};

/**
 * Parses and validates an optional due date value (Date, ISO string, or null).
 * @param {unknown} rawDueDate
 * @returns {Date|null}
 */
const parseDueDate = (rawDueDate) => {
  if (rawDueDate === null || rawDueDate === "") {
    return null;
  }

  if (rawDueDate instanceof Date) {
    if (Number.isNaN(rawDueDate.getTime())) {
      throw new AppError(400, "dueDate must be a valid date or null.");
    }
    return rawDueDate;
  }

  if (typeof rawDueDate !== "string") {
    throw new AppError(400, "dueDate must be a valid ISO date string or null.");
  }

  const parsed = new Date(rawDueDate);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, "dueDate must be a valid date or null.");
  }

  return parsed;
};

/**
 * Parses and validates an optional array of string labels.
 * @param {unknown} rawLabels
 * @returns {string[]}
 */
const parseLabels = (rawLabels) => {
  if (!Array.isArray(rawLabels)) {
    throw new AppError(400, "labels must be an array of strings.");
  }

  if (rawLabels.length > 20) {
    throw new AppError(400, "An issue can have at most 20 labels.");
  }

  const cleaned = [];
  const seen = new Set();

  for (const label of rawLabels) {
    if (typeof label !== "string" || !label.trim() || label.trim().length > 30) {
      throw new AppError(
        400,
        "Each label must be a non-empty string up to 30 characters."
      );
    }

    const trimmed = label.trim();
    const dedupeKey = trimmed.toLowerCase();
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      cleaned.push(trimmed);
    }
  }

  return cleaned;
};

/**
 * Validates role permissions for updating an existing issue and its resolutionNote.
 * @param {object} params
 * @param {string} params.actorRole
 * @param {import("mongoose").Types.ObjectId|string} params.actorId
 * @param {object} params.issue
 * @param {boolean} params.resolutionNoteProvided
 */
const validateIssueUpdatePermissions = ({
  actorRole,
  actorId,
  issue,
  resolutionNoteProvided,
}) => {
  if (actorRole !== "developer") {
    return;
  }

  if (String(issue.assignee || "") !== String(actorId)) {
    throw new AppError(
      403,
      "Developers can only update issues assigned to them."
    );
  }

  if (issue.status === "resolved") {
    throw new AppError(403, "Developers cannot modify resolved issues.");
  }

  if (resolutionNoteProvided) {
    throw new AppError(
      403,
      "Only project testers or admins can modify resolutionNote."
    );
  }
};

/**
 * Validates issue status transitions, role permissions, and rejection explanations.
 * @param {object} params
 * @param {string} params.currentStatus
 * @param {string} params.nextStatus
 * @param {string} params.actorRole
 * @param {boolean} params.resolutionNoteProvided
 * @param {string} [params.resolutionNote]
 * @returns {{ changed: boolean, from?: string, to?: string }}
 */
const validateStatusTransition = ({
  currentStatus,
  nextStatus,
  actorRole,
  resolutionNoteProvided,
  resolutionNote,
}) => {
  if (nextStatus === currentStatus) {
    return { changed: false };
  }

  const allowedTargets = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowedTargets.includes(nextStatus)) {
    throw new AppError(
      400,
      `Invalid status transition from '${currentStatus}' to '${nextStatus}'.`
    );
  }

  if (
    currentStatus === REVIEW_ONLY_SOURCE_STATUS &&
    !REVIEW_ROLES.includes(actorRole)
  ) {
    throw new AppError(
      403,
      "Only project testers or admins can verify, resolve, or reject an issue in review."
    );
  }

  if (currentStatus === "in_review" && nextStatus === "in_progress") {
    if (
      !resolutionNoteProvided ||
      typeof resolutionNote !== "string" ||
      !resolutionNote.trim()
    ) {
      throw new AppError(
        400,
        "A non-empty resolutionNote explanation is required when returning an issue from in_review to in_progress."
      );
    }
  }

  return {
    changed: true,
    from: currentStatus,
    to: nextStatus,
  };
};

module.exports = {
  ISSUE_TYPES,
  ISSUE_STATUSES,
  ISSUE_LEVELS,
  ALLOWED_STATUS_TRANSITIONS,
  parseEnumField,
  parseDueDate,
  parseLabels,
  validateIssueUpdatePermissions,
  validateStatusTransition,
};
