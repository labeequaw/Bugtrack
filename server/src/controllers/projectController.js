const Activity = require("../models/Activity");
const Project = require("../models/Project");
const ProjectMember = require("../models/ProjectMember");
const { recordActivity } = require("../services/activityService");
const { AppError } = require("../utils/errors");
const { formatUserSummary } = require("../utils/formatters");
const {
  generateUniqueProjectKey,
  isValidProjectKey,
  normalizeProjectKey,
} = require("../utils/projectKey");
const { runInTransaction } = require("../utils/transaction");

const VALID_PROJECT_STATUSES = ["active", "archived"];

const formatProject = (project, myRole, extra = {}) => ({
  id: project._id,
  name: project.name,
  key: project.key,
  description: project.description,
  status: project.status,
  createdBy: formatUserSummary(project.createdBy),
  myRole,
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
  ...extra,
});

exports.createProject = async (req, res, next) => {
  try {
    const { name, description, key } = req.body || {};

    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Project name must be between 2 and 100 characters.",
      });
    }

    if (
      description !== undefined &&
      (typeof description !== "string" || description.trim().length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Project description must be a string up to 1000 characters.",
      });
    }

    const trimmedName = name.trim();
    const trimmedDescription = typeof description === "string" ? description.trim() : "";

    let explicitKey = null;
    if (key !== undefined && key !== null) {
      if (typeof key !== "string") {
        return res.status(400).json({
          success: false,
          message: "Project key must be a string.",
        });
      }

      const normalized = normalizeProjectKey(key);
      if (normalized.length > 0) {
        if (!isValidProjectKey(normalized)) {
          return res.status(400).json({
            success: false,
            message: "Project key must be 2 to 10 uppercase alphanumeric characters.",
          });
        }
        explicitKey = normalized;
      }
    }

    let project = null;
    const maxAttempts = explicitKey ? 1 : 5;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        project = await runInTransaction(async (session) => {
          if (explicitKey) {
            const existingKey = await Project.exists({ key: explicitKey }).session(
              session
            );
            if (existingKey) {
              throw new AppError(409, "A project with this key already exists.");
            }
          }

          const candidateKey =
            explicitKey ||
            (await generateUniqueProjectKey(trimmedName, Project, session));

          const createdProject = new Project({
            name: trimmedName,
            key: candidateKey,
            description: trimmedDescription,
            createdBy: req.user._id,
            status: "active",
          });
          await createdProject.save({ session });

          const creatorMembership = new ProjectMember({
            project: createdProject._id,
            user: req.user._id,
            role: "admin",
            addedBy: req.user._id,
          });
          await creatorMembership.save({ session });

          await recordActivity({
            project: createdProject._id,
            actor: req.user._id,
            action: "project_created",
            details: {
              name: createdProject.name,
              key: createdProject.key,
            },
            session,
          });

          return createdProject;
        });
        break;
      } catch (error) {
        const isDuplicateKey = error.code === 11000;
        if (isDuplicateKey && explicitKey) {
          throw new AppError(409, "A project with this key already exists.");
        }
        if (!isDuplicateKey || attempt === maxAttempts) {
          throw error;
        }
      }
    }

    await project.populate("createdBy", "name email role");

    return res.status(201).json({
      success: true,
      message: "Project created successfully.",
      project: formatProject(project, "admin"),
    });
  } catch (error) {
    return next(error);
  }
};

exports.listProjects = async (req, res, next) => {
  try {
    const { status } = req.query;

    if (status !== undefined && !VALID_PROJECT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status filter must be either 'active' or 'archived'.",
      });
    }

    const memberships = await ProjectMember.find({ user: req.user._id })
      .select("project role")
      .lean();

    if (memberships.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        projects: [],
      });
    }

    const roleByProjectId = new Map(
      memberships.map((membership) => [String(membership.project), membership.role])
    );

    const filter = {
      _id: { $in: memberships.map((membership) => membership.project) },
    };

    if (status) {
      filter.status = status;
    }

    const projects = await Project.find(filter)
      .populate("createdBy", "name email role")
      .sort({ updatedAt: -1 });

    const formattedProjects = projects.map((project) =>
      formatProject(project, roleByProjectId.get(String(project._id)))
    );

    return res.status(200).json({
      success: true,
      count: formattedProjects.length,
      projects: formattedProjects,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getProject = async (req, res, next) => {
  try {
    await req.project.populate("createdBy", "name email role");
    const memberCount = await ProjectMember.countDocuments({
      project: req.project._id,
    });

    return res.status(200).json({
      success: true,
      project: formatProject(req.project, req.projectMembership.role, {
        memberCount,
      }),
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const { name, description, key } = req.body || {};

    if (name === undefined && description === undefined && key === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update (name, description, or key).",
      });
    }

    let nextName;
    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100) {
        return res.status(400).json({
          success: false,
          message: "Project name must be between 2 and 100 characters.",
        });
      }
      nextName = name.trim();
    }

    let nextDescription;
    if (description !== undefined) {
      if (typeof description !== "string" || description.trim().length > 1000) {
        return res.status(400).json({
          success: false,
          message: "Project description must be a string up to 1000 characters.",
        });
      }
      nextDescription = description.trim();
    }

    let nextKey;
    if (key !== undefined) {
      if (typeof key !== "string") {
        return res.status(400).json({
          success: false,
          message: "Project key must be a string.",
        });
      }
      nextKey = normalizeProjectKey(key);
      if (!isValidProjectKey(nextKey)) {
        return res.status(400).json({
          success: false,
          message: "Project key must be 2 to 10 uppercase alphanumeric characters.",
        });
      }
    }

    const updatedProject = await runInTransaction(async (session) => {
      const project = await Project.findById(req.project._id).session(session);
      if (!project) {
        throw new AppError(404, "Project not found.");
      }

      if (project.status === "archived") {
        throw new AppError(400, "Archived projects cannot be modified.");
      }

      const changes = {};

      if (nextName !== undefined && nextName !== project.name) {
        changes.name = { from: project.name, to: nextName };
        project.name = nextName;
      }

      if (nextDescription !== undefined && nextDescription !== project.description) {
        changes.description = { from: project.description, to: nextDescription };
        project.description = nextDescription;
      }

      if (nextKey !== undefined && nextKey !== project.key) {
        const duplicate = await Project.exists({
          key: nextKey,
          _id: { $ne: project._id },
        }).session(session);
        if (duplicate) {
          throw new AppError(409, "A project with this key already exists.");
        }
        changes.key = { from: project.key, to: nextKey };
        project.key = nextKey;
      }

      if (Object.keys(changes).length > 0) {
        await project.save({ session });
        await recordActivity({
          project: project._id,
          actor: req.user._id,
          action: "project_updated",
          details: changes,
          session,
        });
      }

      return project;
    });

    await updatedProject.populate("createdBy", "name email role");

    return res.status(200).json({
      success: true,
      message: "Project updated successfully.",
      project: formatProject(updatedProject, req.projectMembership.role),
    });
  } catch (error) {
    return next(error);
  }
};

exports.archiveProject = async (req, res, next) => {
  try {
    const archivedProject = await runInTransaction(async (session) => {
      const project = await Project.findById(req.project._id).session(session);
      if (!project) {
        throw new AppError(404, "Project not found.");
      }

      if (project.status === "archived") {
        throw new AppError(400, "Project is already archived.");
      }

      project.status = "archived";
      await project.save({ session });

      await recordActivity({
        project: project._id,
        actor: req.user._id,
        action: "project_archived",
        details: {
          name: project.name,
          key: project.key,
        },
        session,
      });

      return project;
    });

    await archivedProject.populate("createdBy", "name email role");

    return res.status(200).json({
      success: true,
      message: "Project archived successfully.",
      project: formatProject(archivedProject, req.projectMembership.role),
    });
  } catch (error) {
    return next(error);
  }
};

exports.listProjectActivities = async (req, res, next) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isNaN(rawLimit)
      ? 50
      : Math.min(Math.max(rawLimit, 1), 100);

    const activities = await Activity.find({ project: req.project._id })
      .populate("actor", "name email role")
      .sort({ createdAt: -1 })
      .limit(limit);

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities: activities.map((activity) => ({
        id: activity._id,
        project: activity.project,
        issue: activity.issue,
        action: activity.action,
        details: activity.details,
        actor: formatUserSummary(activity.actor),
        createdAt: activity.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
};
