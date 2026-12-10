const mongoose = require('mongoose');

const socialImpactSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project'
    },
    projectTitle: {
      type: String,
      required: [true, 'Please provide a project or solution title'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    category: {
      type: String,
      trim: true
    },
    district: {
      type: String,
      trim: true
    },
    beneficiariesCount: {
      type: Number,
      required: [true, 'Please enter estimated beneficiaries reached'],
      min: [1, 'Beneficiaries count must be at least 1'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'Beneficiaries count must be a positive whole number'
      }
    },
    targetGroup: {
      type: String,
      trim: true,
      maxlength: [150, 'Target group cannot exceed 150 characters']
    },
    outcomeSummary: {
      type: String,
      required: [true, 'Please provide an outcome summary'],
      trim: true,
      maxlength: [1000, 'Outcome summary cannot exceed 1000 characters']
    },
    impactMetrics: {
      type: String,
      trim: true,
      maxlength: [500, 'Impact metrics cannot exceed 500 characters']
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    completedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

socialImpactSchema.index({ createdAt: -1 });

module.exports = mongoose.model('SocialImpact', socialImpactSchema);
