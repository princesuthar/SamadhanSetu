const dns = require('dns');
const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/samadhan-setu';
  let conn;

  try {
    conn = await mongoose.connect(mongoUri);
  } catch (error) {
    if (
      !mongoUri.startsWith('mongodb+srv://') ||
      !['ETIMEOUT', 'ECONNREFUSED'].includes(error.code)
    ) {
      throw error;
    }

    console.warn('MongoDB DNS lookup timed out; retrying with Cloudflare and Google DNS.');
    dns.setServers(['1.1.1.1', '8.8.8.8']);
    conn = await mongoose.connect(mongoUri);
  }

  console.log(`MongoDB Connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;