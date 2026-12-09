const dns = require('dns');
const mongoose = require('mongoose');

const connectOptions = {
  family: 4,
  serverSelectionTimeoutMS: 10000
};

const isDnsOrNetworkRetryable = (error) =>
  ['ETIMEOUT', 'ECONNREFUSED', 'ENOTFOUND'].includes(error?.code) ||
  /querySrv|EREFUSED|ETIMEOUT/i.test(error?.message || '');

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/samadhan-setu';
  const originalServers = dns.getServers();

  try {
    const conn = await mongoose.connect(mongoUri, connectOptions);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    if (!mongoUri.startsWith('mongodb+srv://') || !isDnsOrNetworkRetryable(error)) {
      throw error;
    }

    console.warn('MongoDB SRV lookup failed; retrying with Cloudflare/Google DNS (IPv4)...');
    try {
      dns.setServers(['1.1.1.1', '8.8.8.8']);
      const conn = await mongoose.connect(mongoUri, connectOptions);
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      return conn;
    } catch (retryError) {
      // Restore system DNS servers and do one final attempt after a short pause
      dns.setServers(originalServers);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const conn = await mongoose.connect(mongoUri, connectOptions);
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      return conn;
    }
  }
};

module.exports = connectDB;
