const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },

    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000 },
    dueDate: { type: Date },

    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },

    // Photos or documents proving the work was done (uploaded to Cloudinary).
    evidence: [
      {
        name: { type: String, trim: true },
        url: { type: String, required: true, trim: true },
        publicId: { type: String, trim: true }, // needed to delete the file from Cloudinary
        resourceType: { type: String, trim: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Milestone', milestoneSchema);