const express = require("express");
const {
  createProject,
  listProjects,
  getProject,
  updateProject,
  archiveProject,
  listProjectActivities,
} = require("../controllers/projectController");
const {
  listMembers,
  addMember,
  updateMemberRole,
  removeMember,
} = require("../controllers/projectMemberController");
const { protect } = require("../middleware/authMiddleware");
const { requireProjectAccess } = require("../middleware/projectMiddleware");
const issueRoutes = require("./issueRoutes");

const router = express.Router();

router.use(protect);

router.post("/", createProject);
router.get("/", listProjects);
router.get("/:projectId", requireProjectAccess(), getProject);
router.patch("/:projectId", requireProjectAccess("admin"), updateProject);
router.patch("/:projectId/archive", requireProjectAccess("admin"), archiveProject);
router.get("/:projectId/activities", requireProjectAccess(), listProjectActivities);

router.get("/:projectId/members", requireProjectAccess(), listMembers);
router.post("/:projectId/members", requireProjectAccess("admin"), addMember);
router.patch(
  "/:projectId/members/:memberId",
  requireProjectAccess("admin"),
  updateMemberRole
);
router.delete(
  "/:projectId/members/:memberId",
  requireProjectAccess("admin"),
  removeMember
);

router.use("/:projectId/issues", issueRoutes);

module.exports = router;
