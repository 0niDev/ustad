import { GoogleGenAI } from '@google/genai';
import { config } from '../config/env.js';

/** The one place that talks to Gemini: timeout, optional fallback model, plain text out. */

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Gemini request timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

let client;

export async function generateText({ system, prompt, temperature = 0 }) {
  client ??= new GoogleGenAI({ apiKey: config.geminiApiKey });
  const models = [config.geminiModel, config.geminiFallbackModel].filter(Boolean);
  let lastError;
  for (const model of models) {
    try {
      const response = await withTimeout(
        client.models.generateContent({ model, contents: prompt, config: { systemInstruction: system, temperature } }),
        config.requestTimeoutMs,
      );
      return String(response.text ?? '');
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}
