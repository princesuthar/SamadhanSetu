const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge', required: true },
    university: { type: mongoose.Schema.Types.ObjectId, ref: 'University', required: true },

    // Optional: filled in when the project is created from an approved proposal.
    proposal: { type: mongoose.Schema.Types.ObjectId, ref: 'Proposal' },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },

    title: { type: String, trim: true, maxlength: 200 },

    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
    },

    // 0 to 100. Updated by PUT /api/projects/:id/progress in Stage 4.
    progress: { type: Number, min: 0, max: 100, default: 0 },

    // Filled when the university submits the final report.
    finalReport: {
      summary: { type: String, trim: true },
      fileUrl: { type: String, trim: true },
      submittedAt: { type: Date },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);