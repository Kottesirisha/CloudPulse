import mongoose from 'mongoose';

export async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', () => {
    console.error('MongoDB connection error.');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('Connected to MongoDB.');
  } catch {
    throw new Error('Failed to connect to MongoDB. Verify that MongoDB is running and configured.');
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
