
require("dotenv").config({ path: "server/.env" });

const dns = require("dns");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../server/src/models/User");
const Project = require("../server/src/models/Project");
const ProjectMember = require("../server/src/models/ProjectMember");
const Issue = require("../server/src/models/Issue");
const Comment = require("../server/src/models/Comment");
const Activity = require("../server/src/models/Activity");

const BASE = "http://127.0.0.1:5000";
const suffix = `${Date.now()}`;
const testEmails = [
  `bugtrack-admin-${suffix}@example.com`,
  `bugtrack-dev-${suffix}@example.com`,
  `bugtrack-outsider-${suffix}@example.com`,
];

let users = [];
let project;
let issue;
let passed = 0;
let failed = 0;

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const check = async (name, fn) => {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL: ${name} — ${error.message}`);
  }
};

const tokenFor = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

const request = async (path, { user, method = "GET", body } = {}) => {
  const headers = {};
  if (user) headers.Cookie = `bugtrack_token=${tokenFor(user)}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {}

  return { status: response.status, data };
};

async function main() {
  const configuredDns = process.env.DNS_SERVERS
    ?.split(",")
    .map((server) => server.trim())
    .filter(Boolean);

  if (configuredDns?.length) dns.setServers(configuredDns);

  assert(process.env.MONGODB_URI, "MONGODB_URI is missing from server/.env");
  assert(process.env.JWT_SECRET, "JWT_SECRET is missing from server/.env");

  await mongoose.connect(process.env.MONGODB_URI);

  const passwordHash = await bcrypt.hash("BugTrackTest123!", 10);

  users = await User.create(
    testEmails.map((email, index) => ({
      name: `BugTrack Test ${index + 1}`,
      email,
      passwordHash,
      role: "developer",
    }))
  );

  project = await Project.create({
    name: `Comments Test ${suffix}`,
    key: `CT${suffix.slice(-7)}`,
    createdBy: users[0]._id,
  });

  await ProjectMember.create([
    {
      project: project._id,
      user: users[0]._id,
      role: "admin",
      addedBy: users[0]._id,
    },
    {
      project: project._id,
      user: users[1]._id,
      role: "developer",
      addedBy: users[0]._id,
    },
  ]);

  issue = await Issue.create({
    project: project._id,
    issueNumber: 1,
    issueKey: `${project.key}-1`,
    title: "Comments integration test issue",
    description: "Temporary issue used by the comments integration test.",
    reporter: users[0]._id,
  });

  const base = `/api/projects/${project._id}/issues/${issue._id}/comments`;
  let adminCommentId;
  let developerCommentId;

  await check("Unauthenticated requests are rejected", async () => {
    const r = await request(base);
    assert(r.status === 401, `Expected 401, received ${r.status}`);
  });

  await check("Non-members cannot access project comments", async () => {
    const r = await request(base, { user: users[2] });
    assert(r.status === 403, `Expected 403, received ${r.status}`);
  });

  await check("Project member can create a comment", async () => {
    const r = await request(base, {
      user: users[0],
      method: "POST",
      body: { content: "  Initial test comment  " },
    });
    assert(r.status === 201, `Expected 201, received ${r.status}`);
    assert(r.data.comment.content === "Initial test comment", "Content was not trimmed");
    adminCommentId = r.data.comment.id;
  });

  await check("Empty comment content is rejected", async () => {
    const r = await request(base, {
      user: users[0],
      method: "POST",
      body: { content: "   " },
    });
    assert(r.status === 400, `Expected 400, received ${r.status}`);
  });

  await check("Non-string comment content is rejected", async () => {
    const r = await request(base, {
      user: users[0],
      method: "POST",
      body: { content: 123 },
    });
    assert(r.status === 400, `Expected 400, received ${r.status}`);
  });

  await check("Comments over 3000 characters are rejected", async () => {
    const r = await request(base, {
      user: users[0],
      method: "POST",
      body: { content: "x".repeat(3001) },
    });
    assert(r.status === 400, `Expected 400, received ${r.status}`);
  });

  await check("Unsupported request fields are rejected", async () => {
    const r = await request(base, {
      user: users[0],
      method: "POST",
      body: { content: "Valid comment", author: users[1]._id },
    });
    assert(r.status === 400, `Expected 400, received ${r.status}`);
  });

  await check("Member can list comments with pagination", async () => {
    const r = await request(`${base}?page=1&limit=1`, { user: users[1] });
    assert(r.status === 200, `Expected 200, received ${r.status}`);
    assert(r.data.count === 1, "Expected one comment on this page");
    assert(r.data.pagination.total === 1, "Expected total of one comment");
  });

  await check("Invalid pagination is rejected", async () => {
    const r = await request(`${base}?page=0`, { user: users[0] });
    assert(r.status === 400, `Expected 400, received ${r.status}`);
  });

  await check("Comment author can edit their own comment", async () => {
    const r = await request(`${base}/${adminCommentId}`, {
      user: users[0],
      method: "PATCH",
      body: { content: "Updated by author" },
    });
    assert(r.status === 200, `Expected 200, received ${r.status}`);
    assert(r.data.comment.content === "Updated by author", "Updated content mismatch");
  });

  await check("Another member cannot edit someone else's comment", async () => {
    const r = await request(`${base}/${adminCommentId}`, {
      user: users[1],
      method: "PATCH",
      body: { content: "Unauthorized edit" },
    });
    assert(r.status === 403, `Expected 403, received ${r.status}`);
  });

  await check("Developer can create their own comment", async () => {
    const r = await request(base, {
      user: users[1],
      method: "POST",
      body: { content: "Developer comment" },
    });
    assert(r.status === 201, `Expected 201, received ${r.status}`);
    developerCommentId = r.data.comment.id;
  });

  await check("Non-author developer cannot delete another member's comment", async () => {
    const r = await request(`${base}/${adminCommentId}`, {
      user: users[1],
      method: "DELETE",
    });
    assert(r.status === 403, `Expected 403, received ${r.status}`);
  });

  await check("Project admin can delete another member's comment", async () => {
    const r = await request(`${base}/${developerCommentId}`, {
      user: users[0],
      method: "DELETE",
    });
    assert(r.status === 200, `Expected 200, received ${r.status}`);
  });

  await check("Comment activity records are created", async () => {
    const activities = await Activity.find({
      project: project._id,
      action: { $in: ["comment_added", "comment_updated", "comment_deleted"] },
    });
    const actions = activities.map((a) => a.action);
    assert(actions.includes("comment_added"), "comment_added activity missing");
    assert(actions.includes("comment_updated"), "comment_updated activity missing");
    assert(actions.includes("comment_deleted"), "comment_deleted activity missing");
  });

  await check("Deleted comment is no longer stored", async () => {
    const exists = await Comment.exists({ _id: developerCommentId });
    assert(!exists, "Deleted comment still exists");
  });
}

main()
  .catch((error) => {
    console.error("TEST SETUP ERROR:", error);
    failed++;
  })
  .finally(async () => {
    try {
      if (project) {
        await Comment.deleteMany({ project: project._id });
        await Activity.deleteMany({ project: project._id });
        await Issue.deleteMany({ project: project._id });
        await ProjectMember.deleteMany({ project: project._id });
        await Project.deleteOne({ _id: project._id });
      }
      if (users.length) {
        await User.deleteMany({ _id: { $in: users.map((u) => u._id) } });
      }
    } catch (cleanupError) {
      console.error("CLEANUP ERROR:", cleanupError.message);
      failed++;
    }

    console.log(`\nComments API results: ${passed} passed, ${failed} failed.`);
    await mongoose.disconnect();
    process.exitCode = failed ? 1 : 0;
  });
