const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Issue",
      required: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: [true, "Comment content is required"],
      trim: true,
      minlength: 1,
      maxlength: 3000,
    },
  },
  { timestamps: true }
);

commentSchema.index({ issue: 1, createdAt: 1, _id: 1 });
commentSchema.index({ project: 1, createdAt: -1 });

module.exports =
  mongoose.models.Comment || mongoose.model("Comment", commentSchema);
