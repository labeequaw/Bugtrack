const mongoose = require("mongoose");
const Project = require("../models/Project");
const ProjectMember = require("../models/ProjectMember");
const User = require("../models/User");
const { recordActivity } = require("../services/activityService");
const { AppError } = require("../utils/errors");
const { formatUserSummary } = require("../utils/formatters");
const { runInTransaction } = require("../utils/transaction");

const PROJECT_ROLES = ["admin", "tester", "developer"];

const formatMember = (member) => ({
  id: member._id,
  project: member.project,
  role: member.role,
  user: formatUserSummary(member.user, { includeActive: true }),
  addedBy: formatUserSummary(member.addedBy),
  createdAt: member.createdAt,
  updatedAt: member.updatedAt,
});

const parseProjectRole = (rawRole) => {
  if (typeof rawRole !== "string") return null;
  const normalized = rawRole.trim().toLowerCase();
  return PROJECT_ROLES.includes(normalized) ? normalized : null;
};

const findProjectMember = async (projectId, memberId, session = null) => {
  const query = ProjectMember.findOne({
    project: projectId,
    $or: [{ _id: memberId }, { user: memberId }],
  });
  return session ? query.session(session) : query;
};

/**
 * Acquires a write lock on an active project within the transaction so concurrent
 * membership additions, role changes, removals, and project archiving serialize safely
 * without modifying project timestamps.
 */
const lockActiveProjectForMemberChange = async (
  projectId,
  session,
  archivedMessage = "Cannot modify members of an archived project."
) => {
  const locked = await Project.findOneAndUpdate(
    { _id: projectId, status: "active" },
    { $inc: { __v: 1 } },
    { session, returnDocument: "after", timestamps: false }
  );
  if (locked) return locked;

  const existing = await Project.findById(projectId).select("status").session(session);
  if (!existing) {
    throw new AppError(404, "Project not found.");
  }
  throw new AppError(400, archivedMessage);
};

exports.listMembers = async (req, res, next) => {
  try {
    const members = await ProjectMember.find({ project: req.project._id })
      .populate("user", "name email role isActive")
      .populate("addedBy", "name email role")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: members.length,
      members: members.map(formatMember),
    });
  } catch (error) {
    return next(error);
  }
};

exports.addMember = async (req, res, next) => {
  try {
    const { email, role } = req.body || {};

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid user email is required.",
      });
    }

    const normalizedRole = parseProjectRole(role);
    if (!normalizedRole) {
      return res.status(400).json({
        success: false,
        message: "Role must be one of: admin, tester, developer.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const member = await runInTransaction(async (session) => {
      const project = await lockActiveProjectForMemberChange(
        req.project._id,
        session,
        "Cannot add members to an archived project."
      );

      const targetUser = await User.findOne({ email: normalizedEmail })
        .select("name email role isActive")
        .session(session);

      if (!targetUser) {
        throw new AppError(404, "No registered user found with that email.");
      }

      if (!targetUser.isActive) {
        throw new AppError(400, "Inactive users cannot be added to a project.");
      }

      const existingMembership = await ProjectMember.exists({
        project: project._id,
        user: targetUser._id,
      }).session(session);

      if (existingMembership) {
        throw new AppError(409, "User is already a member of this project.");
      }

      const createdMember = new ProjectMember({
        project: project._id,
        user: targetUser._id,
        role: normalizedRole,
        addedBy: req.user._id,
      });
      await createdMember.save({ session });

      await recordActivity({
        project: project._id,
        actor: req.user._id,
        action: "member_added",
        details: {
          memberId: createdMember._id,
          userId: targetUser._id,
          email: targetUser.email,
          role: normalizedRole,
        },
        session,
      });

      return createdMember;
    });

    await member.populate("user", "name email role isActive");
    await member.populate("addedBy", "name email role");

    return res.status(201).json({
      success: true,
      message: "Project member added successfully.",
      member: formatMember(member),
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateMemberRole = async (req, res, next) => {
  try {
    const { memberId } = req.params;
    const { role } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(memberId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid member ID.",
      });
    }

    const normalizedRole = parseProjectRole(role);
    if (!normalizedRole) {
      return res.status(400).json({
        success: false,
        message: "Role must be one of: admin, tester, developer.",
      });
    }

    const updatedMember = await runInTransaction(async (session) => {
      const project = await lockActiveProjectForMemberChange(
        req.project._id,
        session
      );

      const member = await findProjectMember(project._id, memberId, session);
      if (!member) {
        throw new AppError(404, "Project member not found.");
      }

      if (member.role === "admin" && normalizedRole !== "admin") {
        const adminCount = await ProjectMember.countDocuments({
          project: project._id,
          role: "admin",
        }).session(session);

        if (adminCount <= 1) {
          throw new AppError(400, "Cannot demote the last admin of the project.");
        }
      }

      const previousRole = member.role;

      if (previousRole !== normalizedRole) {
        member.role = normalizedRole;
        await member.save({ session });

        await recordActivity({
          project: project._id,
          actor: req.user._id,
          action: "member_role_updated",
          details: {
            memberId: member._id,
            userId: member.user,
            previousRole,
            newRole: normalizedRole,
          },
          session,
        });
      }

      return member;
    });

    await updatedMember.populate("user", "name email role isActive");
    await updatedMember.populate("addedBy", "name email role");

    return res.status(200).json({
      success: true,
      message: "Member role updated successfully.",
      member: formatMember(updatedMember),
    });
  } catch (error) {
    return next(error);
  }
};

exports.removeMember = async (req, res, next) => {
  try {
    const { memberId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(memberId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid member ID.",
      });
    }

    await runInTransaction(async (session) => {
      const project = await lockActiveProjectForMemberChange(
        req.project._id,
        session
      );

      const member = await findProjectMember(project._id, memberId, session);
      if (!member) {
        throw new AppError(404, "Project member not found.");
      }

      if (member.role === "admin") {
        const adminCount = await ProjectMember.countDocuments({
          project: project._id,
          role: "admin",
        }).session(session);

        if (adminCount <= 1) {
          throw new AppError(400, "Cannot remove the last admin from the project.");
        }
      }

      await ProjectMember.deleteOne({ _id: member._id }).session(session);

      await recordActivity({
        project: project._id,
        actor: req.user._id,
        action: "member_removed",
        details: {
          memberId: member._id,
          userId: member.user,
          role: member.role,
        },
        session,
      });
    });

    return res.status(200).json({
      success: true,
      message: "Project member removed successfully.",
    });
  } catch (error) {
    return next(error);
  }
};
