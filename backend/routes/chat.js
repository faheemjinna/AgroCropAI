const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// In-memory conversation store keyed by user ID
// Each entry: [{ role: 'user' | 'assistant', text: string, time: number }]
const userConversations = new Map();
const MAX_HISTORY_MESSAGES = 20;

// Helper to get conversation history for a user
function getUserHistory(userId) {
  if (!userConversations.has(userId)) {
    userConversations.set(userId, []);
  }
  return userConversations.get(userId);
}

// Helper to add a message to history
function addMessageToHistory(userId, role, text) {
  const history = getUserHistory(userId);
  history.push({
    role,
    text,
    time: Date.now(),
  });
  // Trim history to last N messages
  if (history.length > MAX_HISTORY_MESSAGES) {
    history.splice(0, history.length - MAX_HISTORY_MESSAGES);
  }
}

// @route   POST /api/chat/agrobot
// @desc    Chat with Agrobot (Gemini-backed assistant with short-term memory)
// @access  Private
router.post('/agrobot', auth, async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ message: 'Message is required and must be a string' });
    }

    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      console.error('Gemini API Key check failed in chat route. GEMINI_API_KEY exists:', !!process.env.GEMINI_API_KEY);
      console.error('All env vars:', Object.keys(process.env).filter(k => k.includes('GEMINI')));
      return res.status(500).json({
        message: 'Gemini API key not configured. Please add GEMINI_API_KEY to your .env file',
      });
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
    const model = genAI.getGenerativeModel({ model: modelName });

    const userId = req.user._id.toString();
    const history = getUserHistory(userId);

    // Build a compact history string for context
    const historyText = history
      .map((m) => `${m.role === 'user' ? 'Farmer' : 'Agrobot'}: ${m.text}`)
      .join('\n');

    const systemPrompt = `You are Agrobot, a friendly agricultural AI assistant embedded inside the AgroCropAI platform.
- You talk to farmers about crops, soil, climate, and yield strategies.
- You know that this platform already has crop recommendation and yield analytics features.
- When relevant, you can suggest using those features, but you do NOT output URLs.
- Keep answers concise, practical, and easy to understand.
- You remember the last few messages in this conversation and can refer back to them.
- The user may have soil metrics and farm details stored in their profile; you may reference them conceptually but you do NOT see raw database values.`;

    const fullPrompt = `${systemPrompt}

Previous conversation (last ${history.length} messages):
${historyText || '(no previous messages)'}

New question from the farmer:
${message}

Respond as Agrobot in a helpful, farmer-friendly tone.`;

    // Add user message to history before sending
    addMessageToHistory(userId, 'user', message);

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    let responseText = response.text().trim();

    // Clean potential markdown fences
    if (responseText.startsWith('```')) {
      responseText = responseText.replace(/^```[a-zA-Z]*\n?/, '').replace(/```$/, '').trim();
    }

    // Add assistant message to history
    addMessageToHistory(userId, 'assistant', responseText);

    return res.json({
      reply: responseText,
      history: getUserHistory(userId),
    });
  } catch (error) {
    console.error('Agrobot chat error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      name: error.name,
      code: error.code
    });
    res.status(500).json({
      message: 'Failed to get response from Agrobot',
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { details: error.stack })
    });
  }
});

module.exports = router;



