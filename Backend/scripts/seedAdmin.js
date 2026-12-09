const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('../models/User');

// Load env variables (root .env takes precedence)
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '../config/.env') });

// Connect to database
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/samadhan-setu');

// Admin user data
const adminUser = {
  name: 'System Administrator',
  email: 'admin@samadhan-setu.com',
  password: 'admin@123',
  role: 'admin',
  accountStatus: 'verified'
};

const seedAdmin = async () => {
  try {
    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin user already exists!');
      process.exit(0);
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminUser.password, salt);

    // Create admin user
    const admin = await User.create({
      name: adminUser.name,
      email: adminUser.email,
      password: hashedPassword,
      role: adminUser.role,
      accountStatus: adminUser.accountStatus,
      createdAt: new Date()
    });

    console.log('Admin user created successfully!');
    console.log('Email:', admin.email);
    console.log('Password:', adminUser.password);
    console.log('\nNote: This password should be changed immediately after first login!');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();