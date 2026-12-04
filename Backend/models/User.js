const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name']
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})?$/,
        'Please add a valid email'
      ]
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: 6,
      select: false
    },
    role: {
      type: String,
      enum: ['citizen', 'university', 'industry', 'admin'],
      required: [true, 'Please select a role']
    },
    contact: {
      phone: {
        type: String
      },
      address: {
        type: String
      }
    },
    accountStatus: {
      type: String,
      enum: ['pending', 'verified', 'suspended'],
      default: 'pending'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate admin emails - admins are seeded, never self-register
userSchema.pre('save', async function(next) {
  if (this.isNew && this.role === 'admin') {
    const existingAdmin = await mongoose.models.User.findOne({ role: 'admin' });
    if (existingAdmin) {
      throw new Error('Admin account already exists - use seed script');
    }
  }
  next();
});

module.exports = mongoose.model('User', userSchema);