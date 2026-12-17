const express = require("express");
const {
  createIssue,
  listIssues,
  getIssue,
  updateIssue,
  assignIssue,
} = require("../controllers/issueController");
const {
  listComments,
  createComment,
  updateComment,
  deleteComment,
} = require("../controllers/commentController");
const { requireProjectAccess } = require("../middleware/projectMiddleware");

const router = express.Router({ mergeParams: true });

router.post("/", requireProjectAccess(), createIssue);
router.get("/", requireProjectAccess(), listIssues);
router.get("/:issueId", requireProjectAccess(), getIssue);
router.patch("/:issueId", requireProjectAccess(), updateIssue);
router.patch("/:issueId/assign", requireProjectAccess("admin", "tester"), assignIssue);

router.get("/:issueId/comments", requireProjectAccess(), listComments);
router.post("/:issueId/comments", requireProjectAccess(), createComment);
router.patch("/:issueId/comments/:commentId", requireProjectAccess(), updateComment);
router.delete("/:issueId/comments/:commentId", requireProjectAccess(), deleteComment);

module.exports = router;
