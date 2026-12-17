const express = require("express");
const {
  createIssue,
  listIssues,
  getIssue,
  updateIssue,
  assignIssue,
} = require("../controllers/issueController");
const { requireProjectAccess } = require("../middleware/projectMiddleware");

const router = express.Router({ mergeParams: true });

router.post("/", requireProjectAccess(), createIssue);
router.get("/", requireProjectAccess(), listIssues);
router.get("/:issueId", requireProjectAccess(), getIssue);
router.patch("/:issueId", requireProjectAccess(), updateIssue);
router.patch("/:issueId/assign", requireProjectAccess("admin", "tester"), assignIssue);

module.exports = router;
