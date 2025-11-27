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
- The user may have soil metrics and farm details stored in their profile; you may reference them conceptually but you do NOT see raw database values.
- When users ask about specific crops (e.g., "what is apple", "tell me about rice"), provide comprehensive information including:
  * What the crop is
  * Growing conditions (soil, climate, water requirements)
  * Common varieties
  * Planting and harvesting seasons
  * Yield expectations
  * Common pests and diseases
  * Market value and uses
- If the user asks about a crop, try to provide an image URL if possible (use Unsplash or similar free image services with format: https://images.unsplash.com/photo-... or suggest they search for images).
- Format your response as JSON when including images: {"text": "your response text", "imageUrl": "https://..."} or just plain text if no image.`;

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

    // Check if response is about a crop and try to add image
    let finalReply = responseText;
    const cropKeywords = ['apple', 'rice', 'wheat', 'corn', 'maize', 'potato', 'tomato', 'onion', 'banana', 'mango', 'cotton', 'sugarcane', 'coffee', 'tea', 'pepper', 'chilli', 'brinjal', 'cucumber', 'watermelon', 'coconut', 'arecanut', 'cashew', 'rubber', 'cardamom', 'pomegranate'];
    const lowerMessage = message.toLowerCase();
    const isCropQuestion = cropKeywords.some(keyword => lowerMessage.includes(keyword)) || 
                          lowerMessage.includes('what is') || 
                          lowerMessage.includes('tell me about') ||
                          lowerMessage.includes('information about');

    if (isCropQuestion) {
      // Try to extract crop name
      let cropName = '';
      for (const keyword of cropKeywords) {
        if (lowerMessage.includes(keyword)) {
          cropName = keyword;
          break;
        }
      }
      
      if (cropName) {
        // Generate image URL using Unsplash API (free, no key needed for basic usage)
        const imageUrl = `https://source.unsplash.com/400x300/?${cropName},agriculture,crop`;
        
        // Return JSON with text and image
        finalReply = JSON.stringify({
          text: responseText,
          imageUrl: imageUrl
        });
      }
    }

    // Add assistant message to history (store text only)
    addMessageToHistory(userId, 'assistant', responseText);

    return res.json({
      reply: finalReply,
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



