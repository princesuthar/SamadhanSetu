const mongoose = require('mongoose');

/**
 * Safely resolve a Mongoose model if another team member's module has been merged.
 * Prevents MissingSchemaError or MODULE_NOT_FOUND before Stage 3/4 merges.
 */
function getOptionalModel(modelName, relativePath) {
  if (mongoose.models[modelName]) {
    return mongoose.models[modelName];
  }
  try {
    return require(relativePath);
  } catch (err) {
    return null;
  }
}

module.exports = { getOptionalModel };
