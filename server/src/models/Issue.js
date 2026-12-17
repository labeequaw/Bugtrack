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
  },
  {
    timestamps: true,
  }
);

// Issue numbers must be unique within each project.
issueSchema.index(
  { project: 1, issueNumber: 1 },
  { unique: true }
);

module.exports =
  mongoose.models.Issue || mongoose.model("Issue", issueSchema);
