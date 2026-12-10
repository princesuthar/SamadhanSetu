const dns = require('dns');
const https = require('https');
const mongoose = require('mongoose');

const connectOptions = {
  family: 4,
  serverSelectionTimeoutMS: 10000
};

const isDnsOrNetworkRetryable = (error) =>
  ['ETIMEOUT', 'ECONNREFUSED', 'ENOTFOUND'].includes(error?.code) ||
  /querySrv|EREFUSED|ETIMEOUT/i.test(error?.message || '');

function dohResolve(name, type) {
  return new Promise((resolve, reject) => {
    const url = `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`;
    https
      .get(url, { timeout: 5000 }, (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(raw);
            resolve(parsed.Answer || []);
          } catch (err) {
            reject(err);
          }
        });
      })
      .on('error', reject)
      .on('timeout', function () {
        this.destroy(new Error('DoH request timed out'));
      });
  });
}

async function resolveSrvUriViaDoH(mongoUri) {
  const parsed = new URL(mongoUri);
  const [srvAnswers, txtAnswers] = await Promise.all([
    dohResolve(`_mongodb._tcp.${parsed.hostname}`, 'SRV'),
    dohResolve(parsed.hostname, 'TXT').catch(() => [])
  ]);

  const hosts = srvAnswers
    .filter((a) => a.type === 33 && a.data)
    .map((a) => {
      const parts = a.data.trim().split(/\s+/);
      const port = parts[2] || '27017';
      const target = (parts[3] || '').replace(/\.$/, '');
      return target ? `${target}:${port}` : null;
    })
    .filter(Boolean);

  if (!hosts.length) {
    throw new Error('No SRV hosts resolved via DNS-over-HTTPS');
  }

  const params = new URLSearchParams();
  for (const ans of txtAnswers) {
    if (ans.type === 16 && ans.data) {
      const cleaned = ans.data.replace(/^"|"$/g, '').replace(/"\s*"/g, '');
      for (const [k, v] of new URLSearchParams(cleaned).entries()) {
        params.set(k, v);
      }
    }
  }
  for (const [k, v] of parsed.searchParams.entries()) {
    params.set(k, v);
  }
  if (!params.has('tls') && !params.has('ssl')) {
    params.set('tls', 'true');
  }

  const auth = parsed.username
    ? `${parsed.username}:${parsed.password}@`
    : '';
  const dbPath = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/';
  return `mongodb://${auth}${hosts.join(',')}${dbPath}?${params.toString()}`;
}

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
      dns.setServers(originalServers);
      console.warn('Direct DNS SRV failed; resolving Atlas shards via DNS-over-HTTPS...');
      const directUri = await resolveSrvUriViaDoH(mongoUri);
      const conn = await mongoose.connect(directUri, connectOptions);
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      return conn;
    }
  }
};

module.exports = connectDB;
