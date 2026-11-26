const dns = require('dns');
const mongoose = require('mongoose');

// Prefer IPv4 — avoids querySrv / ECONNREFUSED quirks on some Windows networks
dns.setDefaultResultOrder('ipv4first');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined');
  }

  const conn = await mongoose.connect(uri, { family: 4 });
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
};

module.exports = connectDB;
