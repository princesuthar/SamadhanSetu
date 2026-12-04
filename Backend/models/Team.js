const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
  {
    university: { type: mongoose.Schema.Types.ObjectId, ref: 'University', required: true },

    // The challenge this team is working on (M1's model, referenced by name).
    challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge', required: true },

    teamName: { type: String, required: true, trim: true, maxlength: 100 },

    members: [
      {
        name: { type: String, required: true, trim: true },
        email: { type: String, trim: true, lowercase: true },
        department: { type: String, trim: true },
      },
    ],

    facultyMentor: {
      name: { type: String, required: true, trim: true },
      email: { type: String, trim: true, lowercase: true },
      department: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Team', teamSchema);