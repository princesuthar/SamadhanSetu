const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    title: {
      type: String,
      required: [true, 'Please add a title']
    },
    message: {
      type: String,
      required: [true, 'Please add a message']
    },
    read: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      enum: ['assignment', 'challenge', 'collaboration', 'verification', 'admin'],
      default: 'admin'
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'type'
    }
  },
  {
    timestamps: true
  }
);

// Index for better query performance
notificationSchema.index({ userId: 1, read: 1 });

module.exports = mongoose.model('Notification', notificationSchema);