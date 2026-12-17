const mongoose = require("mongoose");
const Issue = require("../models/Issue");
const Project = require("../models/Project");
const ProjectMember = require("../models/ProjectMember");
const User = require("../models/User");
const { recordActivity } = require("../services/activityService");
const { AppError } = require("../utils/errors");
const { formatUserSummary } = require("../utils/formatters");
const {
  ISSUE_LEVELS,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  parseDueDate,
  parseEnumField,
  parseLabels,
  validateIssueUpdatePermissions,
  validateStatusTransition,
} = require("../utils/issueWorkflow");
const { runInTransaction } = require("../utils/transaction");

const UPDATABLE_FIELDS = [
  "title",
  "description",
  "type",
  "priority",
  "severity",
  "dueDate",
  "labels",
  "resolutionNote",
  "status",
];

const IMMUTABLE_FIELDS = ["project", "issueNumber", "issueKey", "reporter"];

const SORT_OPTIONS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatIssue = (issue) => ({
  id: issue._id,
  project: issue.project,
  issueNumber: issue.issueNumber,
  issueKey: issue.issueKey,
  title: issue.title,
  description: issue.description,
  type: issue.type,
  status: issue.status,
  priority: issue.priority,
  severity: issue.severity,
  reporter: formatUserSummary(issue.reporter),
  assignee: formatUserSummary(issue.assignee),
  labels: issue.labels,
  dueDate: issue.dueDate,
  resolutionNote: issue.resolutionNote,
  createdAt: issue.createdAt,
  updatedAt: issue.updatedAt,
});

const validateActiveProjectMember = async (projectId, userId, session = null) => {
  if (typeof userId !== "string" || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new AppError(400, "Invalid assignee user ID.");
  }

  const memberQuery = ProjectMember.findOne({
    project: projectId,
    user: userId,
  });
  const membership = session ? await memberQuery.session(session) : await memberQuery;

  if (!membership) {
    throw new AppError(400, "Assignee must be an active member of this project.");
  }

  const userQuery = User.findById(userId).select("isActive");
  const targetUser = session ? await userQuery.session(session) : await userQuery;

  if (!targetUser || !targetUser.isActive) {
    throw new AppError(400, "Assignee must be an active member of this project.");
  }

  return targetUser._id;
};

const parsePositiveInt = (rawValue, fieldName, defaultValue) => {
  if (rawValue === undefined) return defaultValue;
  if (typeof rawValue !== "string" || !/^\d+$/.test(rawValue.trim())) {
    throw new AppError(400, `${fieldName} must be a positive integer.`);
  }
  const parsed = Number.parseInt(rawValue.trim(), 10);
  if (parsed < 1) {
    throw new AppError(400, `${fieldName} must be at least 1.`);
  }
  return parsed;
};

const sameDate = (a, b) => {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return new Date(a).getTime() === new Date(b).getTime();
};

const sameStringArray = (a, b) => {
  if (a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
};

exports.createIssue = async (req, res, next) => {
  try {
    const {
      title,
      description,
      type,
      priority,
      severity,
      assignee,
      dueDate,
      labels,
      resolutionNote,
      status,
    } = req.body || {};

    if (
      typeof title !== "string" ||
      title.trim().length < 3 ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Issue title must be between 3 and 150 characters.",
      });
    }

    if (
      typeof description !== "string" ||
      description.trim().length < 1 ||
      description.trim().length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "Issue description must be between 1 and 5000 characters.",
      });
    }

    if (status !== undefined) {
      const normalizedStatus = parseEnumField(status, ISSUE_STATUSES, "status");
      if (normalizedStatus !== "open") {
        return res.status(400).json({
          success: false,
          message: "New issues must start with status 'open'.",
        });
      }
    }

    if (
      resolutionNote !== undefined &&
      (typeof resolutionNote !== "string" || resolutionNote.trim().length > 2000)
    ) {
      return res.status(400).json({
        success: false,
        message: "resolutionNote must be a string up to 2000 characters.",
      });
    }

    const parsedType =
      type !== undefined ? parseEnumField(type, ISSUE_TYPES, "type") : "bug";
    const parsedPriority =
      priority !== undefined
        ? parseEnumField(priority, ISSUE_LEVELS, "priority")
        : "medium";
    const parsedSeverity =
      severity !== undefined
        ? parseEnumField(severity, ISSUE_LEVELS, "severity")
        : "medium";
    const parsedDueDate = dueDate !== undefined ? parseDueDate(dueDate) : null;
    const parsedLabels = labels !== undefined ? parseLabels(labels) : [];
    const trimmedNote =
      typeof resolutionNote === "string" ? resolutionNote.trim() : "";

    const hasAssignee = assignee !== undefined && assignee !== null && assignee !== "";
    if (hasAssignee && !["admin", "tester"].includes(req.projectMembership.role)) {
      return res.status(403).json({
        success: false,
        message: "Only project admins and testers can assign issues.",
      });
    }

    if (trimmedNote && !["admin", "tester"].includes(req.projectMembership.role)) {
      return res.status(403).json({
        success: false,
        message: "Only project testers or admins can set resolutionNote.",
      });
    }

    const createdIssue = await runInTransaction(async (session) => {
      // Atomically allocate the next issueNumber while preventing concurrent archival.
      const project = await Project.findOneAndUpdate(
        { _id: req.project._id, status: "active" },
        { $inc: { issueCounter: 1 } },
        { session, returnDocument: "after", timestamps: false }
      );

      if (!project) {
        const existing = await Project.findById(req.project._id)
          .select("status")
          .session(session);
        if (!existing) {
          throw new AppError(404, "Project not found.");
        }
        throw new AppError(400, "Cannot create issues in an archived project.");
      }

      let validAssigneeId = null;
      if (hasAssignee) {
        validAssigneeId = await validateActiveProjectMember(
          project._id,
          assignee,
          session
        );
      }

      const issueNumber = project.issueCounter;
      const issueKey = `${project.key}-${issueNumber}`;

      const issue = new Issue({
        project: project._id,
        issueNumber,
        issueKey,
        title: title.trim(),
        description: description.trim(),
        type: parsedType,
        status: "open",
        priority: parsedPriority,
        severity: parsedSeverity,
        reporter: req.user._id,
        assignee: validAssigneeId,
        labels: parsedLabels,
        dueDate: parsedDueDate,
        resolutionNote: trimmedNote,
      });

      await issue.save({ session });

      await recordActivity({
        project: project._id,
        issue: issue._id,
        actor: req.user._id,
        action: "issue_created",
        details: {
          issueKey: issue.issueKey,
          title: issue.title,
          type: issue.type,
          priority: issue.priority,
          severity: issue.severity,
          assignee: validAssigneeId,
        },
        session,
      });

      return issue;
    });

    await createdIssue.populate("reporter", "name email role");
    await createdIssue.populate("assignee", "name email role");

    return res.status(201).json({
      success: true,
      message: "Issue created successfully.",
      issue: formatIssue(createdIssue),
    });
  } catch (error) {
    return next(error);
  }
};

exports.listIssues = async (req, res, next) => {
  try {
    const {
      status,
      priority,
      severity,
      type,
      assignee,
      search,
      q,
      page: rawPage,
      limit: rawLimit,
      sort: rawSort,
    } = req.query;

    const filter = { project: req.project._id };

    if (status !== undefined && status !== "") {
      filter.status = parseEnumField(status, ISSUE_STATUSES, "status");
    }

    if (priority !== undefined && priority !== "") {
      filter.priority = parseEnumField(priority, ISSUE_LEVELS, "priority");
    }

    if (severity !== undefined && severity !== "") {
      filter.severity = parseEnumField(severity, ISSUE_LEVELS, "severity");
    }

    if (type !== undefined && type !== "") {
      filter.type = parseEnumField(type, ISSUE_TYPES, "type");
    }

    if (assignee !== undefined && assignee !== "") {
      if (assignee === "unassigned" || assignee === "null") {
        filter.assignee = null;
      } else if (typeof assignee !== "string" || !mongoose.Types.ObjectId.isValid(assignee)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assignee filter.",
        });
      } else {
        filter.assignee = assignee;
      }
    }

    const searchTerm = typeof search === "string" ? search : typeof q === "string" ? q : "";
    if (searchTerm.trim()) {
      const regex = new RegExp(escapeRegex(searchTerm.trim()), "i");
      filter.$or = [{ issueKey: regex }, { title: regex }, { description: regex }];
    }

    const page = parsePositiveInt(rawPage, "page", 1);
    const requestedLimit = parsePositiveInt(rawLimit, "limit", 20);
    const limit = Math.min(requestedLimit, 100);

    let sortSpec = SORT_OPTIONS.newest;
    if (rawSort !== undefined && rawSort !== "") {
      if (typeof rawSort !== "string" || !SORT_OPTIONS[rawSort.trim().toLowerCase()]) {
        return res.status(400).json({
          success: false,
          message: "sort must be one of: newest, oldest, updated.",
        });
      }
      sortSpec = SORT_OPTIONS[rawSort.trim().toLowerCase()];
    }

    const skip = (page - 1) * limit;

    const [total, issues] = await Promise.all([
      Issue.countDocuments(filter),
      Issue.find(filter)
        .populate("reporter", "name email role")
        .populate("assignee", "name email role")
        .sort(sortSpec)
        .skip(skip)
        .limit(limit),
    ]);

    return res.status(200).json({
      success: true,
      count: issues.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      issues: issues.map(formatIssue),
    });
  } catch (error) {
    return next(error);
  }
};

exports.getIssue = async (req, res, next) => {
  try {
    const { issueId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(issueId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid issue ID.",
      });
    }

    const issue = await Issue.findOne({
      _id: issueId,
      project: req.project._id,
    })
      .populate("reporter", "name email role")
      .populate("assignee", "name email role");

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found in this project.",
      });
    }

    return res.status(200).json({
      success: true,
      issue: formatIssue(issue),
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateIssue = async (req, res, next) => {
  try {
    const { issueId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(issueId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid issue ID.",
      });
    }

    const body = req.body || {};

    if (body.assignee !== undefined) {
      return res.status(400).json({
        success: false,
        message: "Use the /assign endpoint to assign or unassign an issue.",
      });
    }

    for (const immutableField of IMMUTABLE_FIELDS) {
      if (body[immutableField] !== undefined) {
        return res.status(400).json({
          success: false,
          message: `Field '${immutableField}' cannot be modified.`,
        });
      }
    }

    const hasUpdatableField = UPDATABLE_FIELDS.some(
      (field) => body[field] !== undefined
    );
    if (!hasUpdatableField) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one updatable issue field.",
      });
    }

    const updates = {};

    if (body.title !== undefined) {
      if (
        typeof body.title !== "string" ||
        body.title.trim().length < 3 ||
        body.title.trim().length > 150
      ) {
        return res.status(400).json({
          success: false,
          message: "Issue title must be between 3 and 150 characters.",
        });
      }
      updates.title = body.title.trim();
    }

    if (body.description !== undefined) {
      if (
        typeof body.description !== "string" ||
        body.description.trim().length < 1 ||
        body.description.trim().length > 5000
      ) {
        return res.status(400).json({
          success: false,
          message: "Issue description must be between 1 and 5000 characters.",
        });
      }
      updates.description = body.description.trim();
    }

    if (body.type !== undefined) {
      updates.type = parseEnumField(body.type, ISSUE_TYPES, "type");
    }

    if (body.priority !== undefined) {
      updates.priority = parseEnumField(body.priority, ISSUE_LEVELS, "priority");
    }

    if (body.severity !== undefined) {
      updates.severity = parseEnumField(body.severity, ISSUE_LEVELS, "severity");
    }

    if (body.dueDate !== undefined) {
      updates.dueDate = parseDueDate(body.dueDate);
    }

    if (body.labels !== undefined) {
      updates.labels = parseLabels(body.labels);
    }

    const resolutionNoteProvided = body.resolutionNote !== undefined;
    if (resolutionNoteProvided) {
      if (
        typeof body.resolutionNote !== "string" ||
        body.resolutionNote.trim().length > 2000
      ) {
        return res.status(400).json({
          success: false,
          message: "resolutionNote must be a string up to 2000 characters.",
        });
      }
      updates.resolutionNote = body.resolutionNote.trim();
    }

    const nextStatus =
      body.status !== undefined
        ? parseEnumField(body.status, ISSUE_STATUSES, "status")
        : undefined;

    const updatedIssue = await runInTransaction(async (session) => {
      const project = await Project.findById(req.project._id)
        .select("status")
        .session(session);
      if (!project) {
        throw new AppError(404, "Project not found.");
      }
      if (project.status === "archived") {
        throw new AppError(400, "Cannot modify issues in an archived project.");
      }

      const issue = await Issue.findOne({
        _id: issueId,
        project: req.project._id,
      }).session(session);

      if (!issue) {
        throw new AppError(404, "Issue not found in this project.");
      }

      const actorRole = req.projectMembership.role;
      validateIssueUpdatePermissions({
        actorRole,
        actorId: req.user._id,
        issue,
        resolutionNoteProvided,
      });

      let statusChange = { changed: false };
      if (nextStatus !== undefined) {
        statusChange = validateStatusTransition({
          currentStatus: issue.status,
          nextStatus,
          actorRole,
          resolutionNoteProvided,
          resolutionNote: updates.resolutionNote,
        });
      }

      const fieldChanges = {};

      for (const field of [
        "title",
        "description",
        "type",
        "priority",
        "severity",
        "resolutionNote",
      ]) {
        if (updates[field] !== undefined && updates[field] !== issue[field]) {
          fieldChanges[field] = { from: issue[field], to: updates[field] };
          issue[field] = updates[field];
        }
      }

      if (
        updates.dueDate !== undefined &&
        !sameDate(updates.dueDate, issue.dueDate)
      ) {
        fieldChanges.dueDate = { from: issue.dueDate, to: updates.dueDate };
        issue.dueDate = updates.dueDate;
      }

      if (
        updates.labels !== undefined &&
        !sameStringArray(updates.labels, issue.labels)
      ) {
        fieldChanges.labels = { from: issue.labels, to: updates.labels };
        issue.labels = updates.labels;
      }

      if (statusChange.changed) {
        issue.status = statusChange.to;
      }

      const hasFieldChanges = Object.keys(fieldChanges).length > 0;
      if (hasFieldChanges || statusChange.changed) {
        await issue.save({ session });
      }

      if (hasFieldChanges) {
        await recordActivity({
          project: req.project._id,
          issue: issue._id,
          actor: req.user._id,
          action: "issue_updated",
          details: {
            issueKey: issue.issueKey,
            changes: fieldChanges,
          },
          session,
        });
      }

      if (statusChange.changed) {
        await recordActivity({
          project: req.project._id,
          issue: issue._id,
          actor: req.user._id,
          action: "issue_status_changed",
          details: {
            issueKey: issue.issueKey,
            from: statusChange.from,
            to: statusChange.to,
            ...(resolutionNoteProvided
              ? { resolutionNote: issue.resolutionNote }
              : {}),
          },
          session,
        });
      }

      return issue;
    });

    await updatedIssue.populate("reporter", "name email role");
    await updatedIssue.populate("assignee", "name email role");

    return res.status(200).json({
      success: true,
      message: "Issue updated successfully.",
      issue: formatIssue(updatedIssue),
    });
  } catch (error) {
    return next(error);
  }
};

exports.assignIssue = async (req, res, next) => {
  try {
    const { issueId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(issueId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid issue ID.",
      });
    }

    const { assignee } = req.body || {};
    if (assignee === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide an assignee user ID or null to unassign.",
      });
    }

    const updatedIssue = await runInTransaction(async (session) => {
      const project = await Project.findById(req.project._id)
        .select("status")
        .session(session);
      if (!project) {
        throw new AppError(404, "Project not found.");
      }
      if (project.status === "archived") {
        throw new AppError(400, "Cannot modify issues in an archived project.");
      }

      const issue = await Issue.findOne({
        _id: issueId,
        project: req.project._id,
      }).session(session);

      if (!issue) {
        throw new AppError(404, "Issue not found in this project.");
      }

      let nextAssigneeId = null;
      if (assignee !== null && assignee !== "") {
        nextAssigneeId = await validateActiveProjectMember(
          req.project._id,
          assignee,
          session
        );
      }

      const previousAssigneeId = issue.assignee ? String(issue.assignee) : null;
      const targetAssigneeStr = nextAssigneeId ? String(nextAssigneeId) : null;

      if (previousAssigneeId !== targetAssigneeStr) {
        issue.assignee = nextAssigneeId;
        await issue.save({ session });

        await recordActivity({
          project: req.project._id,
          issue: issue._id,
          actor: req.user._id,
          action: "issue_assigned",
          details: {
            issueKey: issue.issueKey,
            from: previousAssigneeId,
            to: targetAssigneeStr,
          },
          session,
        });
      }

      return issue;
    });

    await updatedIssue.populate("reporter", "name email role");
    await updatedIssue.populate("assignee", "name email role");

    return res.status(200).json({
      success: true,
      message: "Issue assignment updated successfully.",
      issue: formatIssue(updatedIssue),
    });
  } catch (error) {
    return next(error);
  }
};
