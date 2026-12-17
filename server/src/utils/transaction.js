const mongoose = require("mongoose");

/**
 * Executes a callback inside a MongoDB ACID transaction using a Mongoose session.
 * Automatically retries transient transaction/write-conflict errors via withTransaction.
 * @template T
 * @param {(session: import("mongoose").ClientSession) => Promise<T>} work
 * @returns {Promise<T>}
 */
const runInTransaction = async (work) => {
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  runInTransaction,
};
