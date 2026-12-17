const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Issue = require("../models/Issue");
const Project = require("../models/Project");
const { recordActivity } = require("../services/activityService");
const { AppError } = require("../utils/errors");
const { formatUserSummary } = require("../utils/formatters");
const { runInTransaction } = require("../utils/transaction");

const MAX_CONTENT_LENGTH = 3000;

const parsePositiveInt = (rawValue, fieldName, defaultValue) => {
  if (rawValue === undefined) return defaultValue;

  if (
    typeof rawValue !== "string" ||
    !/^\d+$/.test(rawValue.trim())
  ) {
    throw new AppError(400, `${fieldName} must be a positive integer.`);
  }

  const parsed = Number.parseInt(rawValue.trim(), 10);

  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new AppError(400, `${fieldName} must be at least 1.`);
  }

  return parsed;
};

const validateContent = (rawContent) => {
  if (typeof rawContent !== "string") {
    throw new AppError(400, "Comment content must be a string.");
  }

  const content = rawContent.trim();

  if (!content) {
    throw new AppError(400, "Comment content cannot be empty.");
  }

  if (content.length > MAX_CONTENT_LENGTH) {
    throw new AppError(
      400,
      `Comment content cannot exceed ${MAX_CONTENT_LENGTH} characters.`
    );
  }

  return content;
};

const validateBodyFields = (body, allowedFields) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError(400, "Request body must be a JSON object.");
  }

  const unsupported = Object.keys(body).filter(
    (field) => !allowedFields.includes(field)
  );

  if (unsupported.length) {
    throw new AppError(
      400,
      `Unsupported request field(s): ${unsupported.join(", ")}.`
    );
  }
};

const validateIds = ({ projectId, issueId, commentId }) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new AppError(400, "Invalid project ID.");
  }

  if (!mongoose.Types.ObjectId.isValid(issueId)) {
    throw new AppError(400, "Invalid issue ID.");
  }

  if (
    commentId !== undefined &&
    !mongoose.Types.ObjectId.isValid(commentId)
  ) {
    throw new AppError(400, "Invalid comment ID.");
  }
};

const findScopedIssue = async (projectId, issueId, session = null) => {
  const query = Issue.findOne({
    _id: issueId,
    project: projectId,
  });

  const issue = session ? await query.session(session) : await query;

  if (!issue) {
    throw new AppError(404, "Issue not found in this project.");
  }

  return issue;
};

/**
 * Serializes comment mutations with project archival while preserving updatedAt.
 */
const lockActiveProject = async (projectId, session) => {
  const locked = await Project.findOneAndUpdate(
    { _id: projectId, status: "active" },
    { $inc: { __v: 1 } },
    { session, returnDocument: "after", timestamps: false }
  );

  if (locked) return locked;

  const existing = await Project.findById(projectId)
    .select("status")
    .session(session);

  if (!existing) {
    throw new AppError(404, "Project not found.");
  }

  throw new AppError(400, "Cannot modify comments in an archived project.");
};

const formatComment = (comment) => ({
  id: comment._id,
  project: comment.project,
  issue: comment.issue,
  content: comment.content,
  author: formatUserSummary(comment.author),
  createdAt: comment.createdAt,
  updatedAt: comment.updatedAt,
});

exports.listComments = async (req, res, next) => {
  try {
    validateIds(req.params);

    const { projectId, issueId } = req.params;

    await findScopedIssue(projectId, issueId);

    const page = parsePositiveInt(req.query.page, "page", 1);
    const requestedLimit = parsePositiveInt(req.query.limit, "limit", 20);
    const limit = Math.min(requestedLimit, 100);
    const skip = (page - 1) * limit;

    const filter = {
      project: req.project._id,
      issue: issueId,
    };

    const [total, comments] = await Promise.all([
      Comment.countDocuments(filter),
      Comment.find(filter)
        .populate("author", "name email role")
        .sort({ createdAt: 1, _id: 1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.status(200).json({
      success: true,
      count: comments.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      comments: comments.map(formatComment),
    });
  } catch (error) {
    return next(error);
  }
};

exports.createComment = async (req, res, next) => {
  try {
    validateIds(req.params);
    validateBodyFields(req.body, ["content"]);

    const content = validateContent(req.body.content);
    const { projectId, issueId } = req.params;

    const comment = await runInTransaction(async (session) => {
      await lockActiveProject(req.project._id, session);
      const issue = await findScopedIssue(projectId, issueId, session);

      const [createdComment] = await Comment.create(
        [
          {
            project: req.project._id,
            issue: issue._id,
            author: req.user._id,
            content,
          },
        ],
        { session }
      );

      await recordActivity({
        project: req.project._id,
        issue: issue._id,
        actor: req.user._id,
        action: "comment_added",
        details: {
          commentId: String(createdComment._id),
          issueKey: issue.issueKey,
        },
        session,
      });

      return createdComment;
    });

    await comment.populate("author", "name email role");

    return res.status(201).json({
      success: true,
      message: "Comment added successfully.",
      comment: formatComment(comment),
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateComment = async (req, res, next) => {
  try {
    validateIds(req.params);
    validateBodyFields(req.body, ["content"]);

    const content = validateContent(req.body.content);
    const { projectId, issueId, commentId } = req.params;

    const comment = await runInTransaction(async (session) => {
      await lockActiveProject(req.project._id, session);
      await findScopedIssue(projectId, issueId, session);

      const existingComment = await Comment.findOne({
        _id: commentId,
        project: req.project._id,
        issue: issueId,
      }).session(session);

      if (!existingComment) {
        throw new AppError(404, "Comment not found in this issue.");
      }

      if (String(existingComment.author) !== String(req.user._id)) {
        throw new AppError(403, "You can only edit your own comments.");
      }

      if (existingComment.content === content) {
        return existingComment;
      }

      const previousContent = existingComment.content;
      existingComment.content = content;
      await existingComment.save({ session });

      await recordActivity({
        project: req.project._id,
        issue: issueId,
        actor: req.user._id,
        action: "comment_updated",
        details: {
          commentId: String(existingComment._id),
          issueKey: (await findScopedIssue(projectId, issueId, session)).issueKey,
          previousLength: previousContent.length,
          newLength: content.length,
        },
        session,
      });

      return existingComment;
    });

    await comment.populate("author", "name email role");

    return res.status(200).json({
      success: true,
      message: "Comment updated successfully.",
      comment: formatComment(comment),
    });
  } catch (error) {
    return next(error);
  }
};

exports.deleteComment = async (req, res, next) => {
  try {
    validateIds(req.params);

    validateBodyFields(req.body || {}, []);

    const { projectId, issueId, commentId } = req.params;

    await runInTransaction(async (session) => {
      await lockActiveProject(req.project._id, session);
      const issue = await findScopedIssue(projectId, issueId, session);

      const comment = await Comment.findOne({
        _id: commentId,
        project: req.project._id,
        issue: issueId,
      }).session(session);

      if (!comment) {
        throw new AppError(404, "Comment not found in this issue.");
      }

      const isAuthor =
        String(comment.author) === String(req.user._id);
      const isAdmin = req.projectMembership.role === "admin";

      if (!isAuthor && !isAdmin) {
        throw new AppError(
          403,
          "Only the comment author or a project admin can delete this comment."
        );
      }

      await recordActivity({
        project: req.project._id,
        issue: issue._id,
        actor: req.user._id,
        action: "comment_deleted",
        details: {
          commentId: String(comment._id),
          issueKey: issue.issueKey,
        },
        session,
      });

      await comment.deleteOne({ session });
    });

    return res.status(200).json({
      success: true,
      message: "Comment deleted successfully.",
    });
  } catch (error) {
    return next(error);
  }
};
