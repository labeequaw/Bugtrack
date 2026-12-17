const mongoose = require("mongoose");
const Project = require("../models/Project");
const ProjectMember = require("../models/ProjectMember");

/**
 * Loads the target project and verifies that the authenticated user is a member,
 * optionally restricting access to specific project-level roles.
 * @param {...("admin"|"tester"|"developer")} allowedRoles
 */
const requireProjectAccess = (...allowedRoles) => async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const { projectId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const membership = await ProjectMember.findOne({
      project: project._id,
      user: req.user._id,
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this project.",
      });
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action in this project.",
      });
    }

    req.project = project;
    req.projectMembership = membership;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  requireProjectAccess,
};
