const KEY_REGEX = /^[A-Z0-9]{2,10}$/;

/**
 * Normalizes a candidate project key to trimmed uppercase.
 * @param {string} rawKey
 * @returns {string}
 */
const normalizeProjectKey = (rawKey) => rawKey.trim().toUpperCase();

/**
 * Validates that a project key is 2-10 uppercase alphanumeric characters.
 * @param {string} key
 * @returns {boolean}
 */
const isValidProjectKey = (key) => KEY_REGEX.test(key);

/**
 * Derives a 2-10 character uppercase alphanumeric base key from a project name.
 * @param {string} name
 * @returns {string}
 */
const buildBaseKeyFromName = (name) => {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  let base = "";

  if (words.length >= 2) {
    base = words
      .map((word) => word[0])
      .join("")
      .slice(0, 6);
  } else if (words.length === 1) {
    base = words[0].slice(0, 4);
  }

  if (base.length < 2) {
    base = `${base}PRJ`.slice(0, 3);
  }

  return base.slice(0, 10);
};

/**
 * Generates a unique uppercase alphanumeric project key (2-10 chars).
 * @param {string} name
 * @param {import("mongoose").Model} ProjectModel
 * @param {import("mongoose").ClientSession|null} [session]
 * @returns {Promise<string>}
 */
const generateUniqueProjectKey = async (name, ProjectModel, session = null) => {
  const base = buildBaseKeyFromName(name);
  const existsWithKey = (key) => {
    const query = ProjectModel.exists({ key });
    return session ? query.session(session) : query;
  };

  if (!(await existsWithKey(base))) {
    return base;
  }

  for (let counter = 2; counter <= 9999; counter += 1) {
    const suffix = String(counter);
    const prefixLength = Math.max(1, 10 - suffix.length);
    const candidate = `${base.slice(0, prefixLength)}${suffix}`;

    if (isValidProjectKey(candidate) && !(await existsWithKey(candidate))) {
      return candidate;
    }
  }

  throw new Error("Unable to generate a unique project key.");
};

module.exports = {
  normalizeProjectKey,
  isValidProjectKey,
  buildBaseKeyFromName,
  generateUniqueProjectKey,
};
