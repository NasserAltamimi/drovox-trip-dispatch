const mongoose = require('mongoose');

// One row per problem found in the data files, so nothing is dropped silently.
const importIssueSchema = new mongoose.Schema({
  record_id: { type: String, required: true },
  problem: { type: String, required: true },
  action: { type: String, required: true },
  raw: { type: Object, required: true } // the original record, untouched
});

module.exports = mongoose.model('ImportIssue', importIssueSchema);
