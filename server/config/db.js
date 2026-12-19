import mongoose from 'mongoose';

export async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('Connected to MongoDB.');
  } catch (err) {
    throw new Error(
      `Failed to connect to MongoDB. Verify that MongoDB is running and MONGODB_URI is valid. Details: ${err.message}`
    );
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
