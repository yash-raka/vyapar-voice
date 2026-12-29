const mongoose = require('mongoose');

let cachedPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    const err = new Error('MONGO_URI is not defined in environment variables');
    if (process.env.VERCEL) throw err;
    console.error(err.message);
    process.exit(1);
  }

  if (!cachedPromise) {
    cachedPromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10000 })
      .then((conn) => {
        console.log(`MongoDB Atlas Connected: ${conn.connection.host}`);
        return conn;
      })
      .catch((error) => {
        cachedPromise = null;
        if (process.env.VERCEL) throw error;
        console.error(`MongoDB Atlas Connection Error: ${error.message}`);
        process.exit(1);
      });
  }

  return cachedPromise;
};

module.exports = connectDB;
