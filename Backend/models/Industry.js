const mongoose = require('mongoose');

const industrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    companyName: {
      type: String,
      required: [true, 'Please add a company name']
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    category: {
      type: String,
      required: [true, 'Please select a category']
    },
    expertise: {
      type: [String],
      default: []
    },
    availableResources: {
      type: [String],
      default: []
    },
    website: {
      type: String,
      match: [
        /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#=]*)?/,
        'Please provide a valid URL'
      ]
    },
    location: {
      address: {
        type: String
      },
      city: {
        type: String
      },
      district: {
        type: String
      },
      state: {
        type: String
      },
      country: {
        type: String,
        default: 'India'
      }
    },
    size: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']
    },
    // Projects that industry has collaborated on
    collaborations: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Collaboration'
      }
    ],
    verified: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Index for better query performance
industrySchema.index({ companyName: 1 });

module.exports = mongoose.model('Industry', industrySchema);