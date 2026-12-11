const Groq = require('groq-sdk');
const env = require('../config/env');
const { AppError } = require('../utils/errors');

let groqInstance = null;

function getGroqClient() {
  if (!env.groqApiKey) {
    throw new AppError(
      'AI assistant is not configured (missing GROQ_API_KEY on server).',
      503,
      'AI_NOT_CONFIGURED'
    );
  }
  if (!groqInstance) {
    groqInstance = new Groq({
      apiKey: env.groqApiKey,
      timeout: 30000,
    });
  }
  return groqInstance;
}

async function createChatCompletion({
  messages,
  tools,
  tool_choice,
  response_format,
  model = env.groqModel,
  temperature = 0.2,
  max_tokens = 1200,
}) {
  const client = getGroqClient();
  try {
    const payload = {
      model,
      messages,
      temperature,
      max_tokens,
    };
    if (tools && tools.length > 0) {
      payload.tools = tools;
      payload.tool_choice = tool_choice || 'auto';
    }
    if (response_format) {
      payload.response_format = response_format;
    }

    return await client.chat.completions.create(payload);
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error('[Groq API Error]', err?.message || err);
    throw new AppError(
      'Unable to reach AI service right now. Please try again shortly.',
      502,
      'AI_PROVIDER_ERROR'
    );
  }
}

module.exports = { getGroqClient, createChatCompletion };
