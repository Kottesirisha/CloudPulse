import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cloudpulse';

async function startServer() {
  try {
    await connectDatabase(MONGODB_URI);
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`CloudPulse API server running on http://localhost:${PORT}`);
    });
  } catch {
    console.error('Failed to start CloudPulse server. Verify the database configuration.');
    process.exit(1);
  }
}

startServer();
