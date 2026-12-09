const mongoose = require('mongoose');

const collaborationSchema = new mongoose.Schema(
  {
    industryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Industry',
      required: true
    },
    industryUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Please specify a project to collaborate on']
    },
    projectTitle: {
      type: String,
      trim: true
    },
    supportType: {
      type: String,
      enum: ['mentorship', 'funding', 'equipment', 'technical'],
      required: [true, 'Please select a support type']
    },
    description: {
      type: String,
      required: [true, 'Please describe your collaboration offer'],
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    estimatedValue: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewRemarks: {
      type: String,
      maxlength: [500, 'Remarks cannot exceed 500 characters']
    },
    reviewedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

collaborationSchema.index({ industryId: 1, projectId: 1 });
collaborationSchema.index({ status: 1 });

module.exports = mongoose.model('Collaboration', collaborationSchema);
