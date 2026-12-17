const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Issue",
      default: null,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        "issue_created",
        "issue_updated",
        "issue_assigned",
        "issue_status_changed",
        "status_changed",
        "assignee_changed",
        "comment_added",
        "comment_updated",
        "comment_deleted",
        "project_created",
        "project_updated",
        "project_archived",
        "member_added",
        "member_role_updated",
        "member_removed",
      ],
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Activity || mongoose.model("Activity", activitySchema);
