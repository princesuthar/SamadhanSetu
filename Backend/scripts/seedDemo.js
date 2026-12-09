const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

const User = require('../models/User');
const Industry = require('../models/Industry');
const SocialImpact = require('../models/SocialImpact');
const Notification = require('../models/Notification');
const Challenge = require('../models/Challenge');

dotenv.config({ path: path.join(__dirname, '../config/.env') });

async function ensureUser({ name, email, password, role, accountStatus, contact }) {
  let user = await User.findOne({ email });
  if (user) return user;

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  user = await User.create({
    name,
    email,
    password: hashedPassword,
    role,
    accountStatus,
    contact
  });
  return user;
}

async function seedDemo() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/samadhan-setu');
    console.log('Connected to MongoDB for demo seeding...');

    const admin = await ensureUser({
      name: 'System Administrator',
      email: 'admin@samadhan-setu.com',
      password: 'admin@123',
      role: 'admin',
      accountStatus: 'verified'
    });

    const citizen = await ensureUser({
      name: 'Asha Devi (Demo Citizen)',
      email: 'citizen@samadhan-setu.com',
      password: 'password123',
      role: 'citizen',
      accountStatus: 'verified',
      contact: { phone: '9876543210', address: 'Ranchi, Jharkhand' }
    });

    const university = await ensureUser({
      name: 'BIT Mesra Innovation Cell (Demo University)',
      email: 'university@samadhan-setu.com',
      password: 'password123',
      role: 'university',
      accountStatus: 'verified',
      contact: { phone: '9876500001', address: 'Mesra, Ranchi' }
    });

    const industryUser = await ensureUser({
      name: 'GreenTech CSR Foundation (Demo Industry)',
      email: 'industry@samadhan-setu.com',
      password: 'password123',
      role: 'industry',
      accountStatus: 'verified',
      contact: { phone: '9876500002', address: 'Jamshedpur, Jharkhand' }
    });

    // Demo Industry Profile
    const existingIndustry = await Industry.findOne({ user: industryUser._id });
    if (!existingIndustry) {
      await Industry.create({
        user: industryUser._id,
        companyName: 'GreenTech CSR Foundation',
        category: 'Clean Water & Rural Infrastructure',
        description: 'Supporting student-led civic innovation through mentorship, seed grants, and IoT testing equipment.',
        expertise: ['Water Filtration', 'Solar Microgrids', 'IoT Sensors'],
        availableResources: ['Mentorship', 'Funding', 'Equipment', 'Technical Support'],
        website: 'https://greentech-csr.example.com',
        size: '51-200',
        location: {
          address: 'Adityapur Industrial Area',
          city: 'Jamshedpur',
          district: 'East Singhbhum',
          state: 'Jharkhand',
          country: 'India'
        },
        verified: true
      });
    }

    // Demo Challenges (from M1 Challenge model)
    const existingChallenges = await Challenge.countDocuments({ submittedBy: citizen._id });
    if (existingChallenges === 0) {
      await Challenge.insertMany([
        {
          title: 'Drinking Water Filtration Shortage in Bundu Block',
          description: 'Over 120 households lack access to clean drinking water due to high iron and turbidity levels in local handpumps.',
          category: 'Water',
          state: 'Jharkhand',
          district: 'Ranchi',
          villageOrCity: 'Bundu',
          location: 'Near Primary School Ward 4',
          requiredExpertise: ['Civil Engineering', 'Environmental Science'],
          submittedBy: citizen._id,
          status: 'approved',
          priority: 'high'
        },
        {
          title: 'Low-Cost Crop Disease Detection for Paddy Farmers',
          description: 'Smallholder farmers need an accessible offline diagnostic tool to detect rice blast early before harvest loss.',
          category: 'Agriculture',
          state: 'Jharkhand',
          district: 'Hazaribagh',
          villageOrCity: 'Ichak',
          location: 'Ichak Krishi Kendra',
          requiredExpertise: ['Agriculture', 'Biotechnology'],
          submittedBy: citizen._id,
          status: 'submitted',
          priority: 'medium'
        },
        {
          title: 'Solar Microgrid Backup for Village Digital Classroom',
          description: 'Frequent 6-hour daytime power cuts interrupt computer literacy sessions for 80 middle school students.',
          category: 'Electricity',
          state: 'Jharkhand',
          district: 'Dhanbad',
          villageOrCity: 'Govindpur',
          location: 'Government Middle School',
          requiredExpertise: ['Electrical Engineering'],
          submittedBy: citizen._id,
          status: 'completed',
          priority: 'high'
        }
      ]);
    }

    // Demo Social Impact Record
    const existingImpacts = await SocialImpact.countDocuments();
    if (existingImpacts === 0) {
      await SocialImpact.create({
        projectTitle: 'Solar Microgrid Backup for Village Digital Classroom',
        category: 'Electricity',
        district: 'Dhanbad',
        beneficiariesCount: 320,
        targetGroup: 'Middle school students & teachers',
        outcomeSummary: 'Installed 3 kW solar microgrid ensuring uninterrupted digital learning throughout school hours.',
        impactMetrics: '99% classroom uptime; 80+ students trained weekly',
        recordedBy: admin._id
      });
    }

    // Welcome notification for industry user if none exist
    const existingNotifs = await Notification.countDocuments({ userId: industryUser._id });
    if (existingNotifs === 0) {
      await Notification.create({
        userId: industryUser._id,
        title: 'Welcome to SamadhanSetu',
        message: 'Your demo Industry account is verified and ready to browse projects and submit collaboration offers.',
        type: 'verification',
        relatedId: industryUser._id
      });
    }

    console.log('\nDemo data seeded successfully!');
    console.log('Demo Credentials:');
    console.log('  Admin:      admin@samadhan-setu.com      / admin@123');
    console.log('  Citizen:    citizen@samadhan-setu.com    / password123');
    console.log('  University: university@samadhan-setu.com / password123');
    console.log('  Industry:   industry@samadhan-setu.com   / password123');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Demo seed error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedDemo();
