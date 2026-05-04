require('dotenv').config();

module.exports = async (req, res) => {
  // This is what allows the Vercel Web App to talk to the backend file (This file)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // Handle the browser's "Pre-flight" check
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Verification check: This basically checks if the environment variables loaded?
  const hasMongo = !!process.env.MONGODB_URI;
  const hasGemini = !!process.env.GEMINI_API_KEY;

  // The Response
  res.status(200).json({
    status: "Online",
    message: "Wilds Engine Initialized! 🌲",
    database_ready: hasMongo,
    ai_ready: hasGemini,
    mode: "Syllabus-to-Quiz",
    version: "2.0-web-compatible"
  });
};