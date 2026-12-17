const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    issueNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    issueKey: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]+-\d+$/, "Issue key must follow PROJECTKEY-NUMBER format"],
    },
    title: {
      type: String,
      required: [true, "Issue title is required"],
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, "Issue description is required"],
      trim: true,
      maxlength: 5000,
    },
    type: {
      type: String,
      enum: ["bug", "feature", "task"],
      default: "bug",
    },
    status: {
      type: String,
      enum: ["open", "in_progress", "in_review", "resolved"],
      default: "open",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    labels: {
      type: [String],
      default: [],
    },
    dueDate: {
      type: Date,
      default: null,
    },
    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Issue numbers and issue keys must be unique within each project.
issueSchema.index(
  { project: 1, issueNumber: 1 },
  { unique: true }
);
issueSchema.index(
  { project: 1, issueKey: 1 },
  { unique: true }
);
issueSchema.index({ project: 1, status: 1, createdAt: -1 });
issueSchema.index({ project: 1, assignee: 1 });

module.exports =
  mongoose.models.Issue || mongoose.model("Issue", issueSchema);
