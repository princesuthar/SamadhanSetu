const mongoose = require('mongoose');

// ---------------------------------------------------------------------------
// Shared contract values (WORKFLOW.md Stage 0 / README section 9).
// Other members can reuse them: const Challenge = require('./Challenge');
// Challenge.STATUSES, Challenge.CATEGORIES, Challenge.EXPERTISE ...
// ---------------------------------------------------------------------------
const STATUSES = [
  'submitted',
  'needs_info',
  'approved',
  'rejected',
  'assigned',
  'accepted',
  'in_progress',
  'completed'
];

const PRIORITIES = ['low', 'medium', 'high'];

const CATEGORIES = [
  'Water',
  'Waste Management',
  'Agriculture',
  'Education',
  'Healthcare',
  'Environment',
  'Electricity',
  'Roads and Transport',
  'Rural Development'
];

// Spelling must match exactly with University.expertise (M2) for matching.
const EXPERTISE = [
  'Civil Engineering',
  'Environmental Science',
  'Computer Science',
  'Information Technology',
  'Agriculture',
  'Biotechnology',
  'Electrical Engineering'
];

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true }, // Cloudinary public_id
    resourceType: { type: String, enum: ['image', 'raw'], default: 'image' }, // PDFs are stored as 'raw'
    originalName: { type: String }
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    remarks: { type: String, trim: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const challengeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a title'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters']
    },
    description: {
      type: String,
      required: [true, 'Please add a description'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    category: {
      type: String,
      required: [true, 'Please select a category'],
      enum: {
        values: CATEGORIES,
        message: '{VALUE} is not a valid category'
      }
    },
    state: {
      type: String,
      required: [true, 'Please add a state'],
      trim: true
    },
    district: {
      type: String,
      required: [true, 'Please add a district'],
      trim: true
    },
    villageOrCity: {
      type: String,
      required: [true, 'Please add a village or city'],
      trim: true
    },
    location: {
      type: String, // landmark / address / free-text location details
      trim: true,
      maxlength: [300, 'Location cannot exceed 300 characters']
    },

    // Filled by the admin during review (WORKFLOW.md Stage 0 recommendation)
    requiredExpertise: {
      type: [
        {
          type: String,
          enum: {
            values: EXPERTISE,
            message: '{VALUE} is not a valid expertise'
          }
        }
      ],
      default: []
    },

    // Uploaded images / PDFs (Cloudinary). Field name follows README section 9.
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 5,
        message: 'You can upload a maximum of 5 files'
      }
    },

    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: '{VALUE} is not a valid status'
      },
      default: 'submitted'
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: '{VALUE} is not a valid priority'
      },
      default: 'medium'
    },

    assignedUniversity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University', // model owned by M2
      default: null
    },
    adminRemarks: {
      type: String,
      trim: true,
      maxlength: [1000, 'Remarks cannot exceed 1000 characters']
    },

    // Additive field (not in README list) used for the Challenge Tracking timeline.
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    }
  },
  { timestamps: true } // createdAt, updatedAt
);

// Record the first status automatically when a challenge is created.
challengeSchema.pre('save', function (next) {
  if (this.isNew && this.statusHistory.length === 0) {
    this.statusHistory.push({
      status: this.status,
      remarks: 'Challenge submitted',
      changedBy: this.submittedBy
    });
  }
  next();
});

// Common query patterns: citizen's own list, admin filter by status, newest first.
challengeSchema.index({ submittedBy: 1, status: 1, createdAt: -1 });
challengeSchema.index({ status: 1, createdAt: -1 });
challengeSchema.index({ title: 'text', description: 'text' }); // for Stage 4 search

const Challenge = mongoose.model('Challenge', challengeSchema);

Challenge.STATUSES = STATUSES;
Challenge.PRIORITIES = PRIORITIES;
Challenge.CATEGORIES = CATEGORIES;
Challenge.EXPERTISE = EXPERTISE;

module.exports = Challenge;
