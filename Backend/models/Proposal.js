const mongoose = require('mongoose');

const proposalSchema = new mongoose.Schema(
  {
    challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge', required: true },
    university: { type: mongoose.Schema.Types.ObjectId, ref: 'University', required: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },

    solutionDescription: { type: String, required: true, trim: true, maxlength: 3000 },
    technologies: { type: [String], default: [] },
    budget: { type: Number, min: 0, default: 0 },
    timeline: { type: String, trim: true }, // e.g. "12 weeks"

    // Status values come from CONTRACT.md: submitted, approved, rejected.
    status: {
      type: String,
      enum: ['submitted', 'approved', 'rejected'],
      default: 'submitted',
    },

    adminRemarks: { type: String, trim: true, default: '' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Proposal', proposalSchema);