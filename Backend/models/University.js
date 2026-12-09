const mongoose = require('mongoose');
const { EXPERTISE_LIST } = require('../constants/expertise');

const universitySchema = new mongoose.Schema(
  {
    // Link to the login account. unique: one user, one university profile.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    universityName: {
      type: String,
      required: [true, 'University name is required'],
      trim: true,
      maxlength: 150,
    },

    description: { type: String, trim: true, maxlength: 1000 },
    website: { type: String, trim: true },
    contactPerson: { type: String, trim: true, maxlength: 100 },
    phone: { type: String, trim: true },

    address: {
      city: { type: String, trim: true },
      district: { type: String, trim: true },
      state: { type: String, trim: true },
    },

    // Departments inside the university, e.g. "Civil Engineering Department".
    // An array of small objects (sub-documents).
    departments: [
      {
        name: { type: String, required: true, trim: true },
        headOfDepartment: { type: String, trim: true },
      },
    ],

    // The key field for matching. Each item must be one of EXPERTISE_LIST.
    // We use [{ type: String, enum }] so the check applies to EVERY item in the array.
    expertise: {
      type: [{ type: String, enum: EXPERTISE_LIST }],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('University', universitySchema);