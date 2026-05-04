const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");

const client = new MongoClient(process.env.MONGODB_URI);
let isConnected = false;

async function connectToDatabase() {
  if (isConnected) return;
  await client.connect();
  isConnected = true;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    await connectToDatabase();
    const db = client.db("wilds_db"); 
    const players = db.collection("players");

    if (req.method === 'POST') {
      const { 
        action, username, password, 
        xpUpdate, gemUpdate, leaderboardOptIn, 
        quizResults, clearHistory, 
        selectedCharacter,
        outfitName, // For equipping items
        purchaseOutfit // For buying items
      } = req.body;

      //  SIGNUP
      if (action === 'signup') {
        const existing = await players.findOne({ username: username.trim() });
        if (existing) return res.status(400).json({ error: "Warrior name already taken!" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = {
          username: username.trim(),
          password: hashedPassword,
          character: selectedCharacter || "Moni",
          equippedOutfit: "base", // Starts with stage1 look
          ownedOutfits: ["base"], 
          totalXP: 0,
          gems: 0,
          participateInLeaderboard: leaderboardOptIn || false,
          answeredQuestions: [] 
        };
        await players.insertOne(newUser);
        return res.status(201).json({ message: "Account forged!", username });
      }

      // EQUIP (Swapping between owned items)
      if (action === 'equip') {
        const result = await players.findOneAndUpdate(
          { username: username.trim() },
          { $set: { equippedOutfit: outfitName } },
          { returnDocument: 'after' }
        );
        const finalDoc = result.value || result;
        const { password: _, ...cleanUser } = finalDoc;
        return res.status(200).json(cleanUser);
      }

      // LOGIN 
      if (action === 'login') {
        const user = await players.findOne({ username: username.trim() });
        if (!user) return res.status(404).json({ error: "User not found." });
        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ error: "Access denied." });
        
        const { password: _, ...userPublicData } = user;
        return res.status(200).json(userPublicData);
      }

      // XP, Gems, and Purchases
      const updateData = {};
      
      // Handle XP and Gems (Supports negative for purchases)
      if (xpUpdate !== undefined || gemUpdate !== undefined) {
        updateData.$inc = { totalXP: Number(xpUpdate) || 0, gems: Number(gemUpdate) || 0 };
      }

      // Handle simple $set updates
      const setData = {};
      if (leaderboardOptIn !== undefined) setData.participateInLeaderboard = leaderboardOptIn;
      
      const isPurging = clearHistory === true || clearHistory === 'true';
      if (isPurging) setData.answeredQuestions = []; 
      if (Object.keys(setData).length > 0) updateData.$set = setData;

      // Handle $push updates (Quiz History & Inventory)
      const pushData = {};
      if (quizResults && Array.isArray(quizResults) && !isPurging) {
        pushData.answeredQuestions = { $each: quizResults };
      }
      if (purchaseOutfit) {
        pushData.ownedOutfits = purchaseOutfit; 
      }
      if (Object.keys(pushData).length > 0) updateData.$push = pushData;

      const result = await players.findOneAndUpdate(
        { username: username.trim() },
        updateData,
        { returnDocument: 'after' }
      );
      
      if (!result) return res.status(404).json({ error: "Explorer not found." });
      
      const finalDoc = result.value || result;
      const { password: _, ...cleanUser } = finalDoc;
      return res.status(200).json(cleanUser);
    } 
    
    // GET METHOD
    if (req.method === 'GET') {
      const { username, type } = req.query;
      
      if (type === 'leaderboard') {
        const topPlayers = await players.find({ participateInLeaderboard: true })
          .sort({ totalXP: -1 }).limit(10).toArray();
        return res.status(200).json(topPlayers);
      }
      
      const user = await players.findOne({ username: username.trim() });
      if (!user) return res.status(404).json({ error: "User not found." });
      
      const { password: _, ...userPublicData } = user;
      return res.status(200).json(userPublicData);
    }

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};