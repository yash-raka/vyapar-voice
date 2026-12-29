require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const connectDB = require('./src/config/db');
const socketSetup = require('./src/config/socket');
const { seedAll } = require('./src/scripts/seedAll');

const authRoutes = require('./src/routes/authRoutes');
const productRoutes = require('./src/routes/productRoutes');
const orderRoutes = require('./src/routes/orderRoutes');
const billRoutes = require('./src/routes/billRoutes');
const logRoutes = require('./src/routes/logRoutes');
const uploadRoutes = require('./src/routes/uploadRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
].filter(Boolean);

const corsOrigin = (origin, callback) => {
  if (!origin || allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin)) {
    return callback(null, true);
  }
  return callback(new Error('Not allowed by CORS'));
};

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

app.set('io', io);
socketSetup(io);

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Ensure MongoDB connection and initial seed on serverless cold starts (e.g., Vercel)
let seeded = false;
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    if (!seeded) {
      seeded = true;
      await seedAll(false);
    }
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', service: 'WholeSaleMart + VoicePOS', timestamp: new Date().toISOString() })
);
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

async function attachRedisAdapter(ioInstance) {
  if (!process.env.REDIS_URL) return;
  try {
    const { createClient } = require('redis');
    const { createAdapter } = require('@socket.io/redis-adapter');
    const pubClient = createClient({ url: process.env.REDIS_URL });
    const subClient = pubClient.duplicate();
    await Promise.all([pubClient.connect(), subClient.connect()]);
    ioInstance.adapter(createAdapter(pubClient, subClient));
    console.log('✅ Socket.IO Redis adapter connected for horizontal scaling');
  } catch (err) {
    console.warn('⚠️ Redis adapter unavailable, using in-memory Socket.IO:', err.message);
  }
}

async function start() {
  await connectDB();
  await attachRedisAdapter(io);
  await seedAll(false);
  seeded = true;
  server.listen(PORT, () => {
    console.log(`\n🚀 Unified WholeSaleMart + VoicePOS Backend running on http://localhost:${PORT}`);
    console.log(`   Admin:    admin@mystore.com / Admin@123456 (or username: admin)`);
    console.log(`   Billing:  billing@mystore.com / bill123 (or username: billing)`);
    console.log(`   Customer: customer@mystore.com / cust123\n`);
  });
}

if (!process.env.VERCEL) {
  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = app;
