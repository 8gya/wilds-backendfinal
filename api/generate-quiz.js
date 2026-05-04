const { GoogleGenerativeAI } = require("@google/generative-ai")

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') return res.status(200).end();
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: "Only POST requests are allowed." });
  }

  const { syllabusText, difficulty, count } = req.body;

  if (!syllabusText) {
    return res.status(400).json({ error: "No syllabus text provided." });
  }

  // Enforce the exact number the user picked in the app (defaulting to 5 as a fallback)
  const requestedCount = count || 5;

  try {
    // 2. Force JSON output directly at the model level
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
      }
    }); 

    // 3. Strict schema prompt
    const prompt = `
      You are an expert tutor. Generate a ${difficulty || 'Medium'} difficulty multiple-choice quiz based on the following text:
      "${syllabusText.substring(0, 2000)}"
      
      CRITICAL INSTRUCTION: You MUST return EXACTLY ${requestedCount} questions. No more, no less.
      
      Your output must match this exact JSON schema:
      {
        "quiz": [
          {
            "question": "The question text",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correctAnswer": "The exact string of the correct option"
          }
        ]
      }
    `;

    // 4. Execute and parse
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    const quizData = JSON.parse(responseText);

    // 5. Send response
    return res.status(200).json(quizData);

  } catch (error) {
    console.error("AI Generation Error:", error.message);
    return res.status(500).json({ 
      error: "The server encountered an error generating the trial.",
      details: error.message
    });
  }
};