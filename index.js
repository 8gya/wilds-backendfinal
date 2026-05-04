// File: api/index.js
module.exports = (req, res) => {
  // These headers are vital for your mobile app to connect later
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');

  // This is the "API Code" the browser is looking for
  res.status(200).json({
    message: "Wilds Engine is officially LIVE! 🌲",
    success: true,
    environment: "Production"
  });
};