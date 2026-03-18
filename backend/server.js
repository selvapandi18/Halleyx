require('dotenv').config();

const app       = require('./src/app');
const connectDB = require('./src/config/database');

const PORT = parseInt(process.env.PORT, 10) || 5000;

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`   Health : http://localhost:${PORT}/api/health`);
    console.log(`   API    : http://localhost:${PORT}/api/workflows`);
  });
}

start().catch((err) => {
  console.error('❌ Startup failed:', err.message);
  process.exit(1);
});