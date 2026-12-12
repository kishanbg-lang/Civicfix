import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';

let geminiClient = null;

const PLACEHOLDER_KEYS = new Set([
  '',
  'your_actual_api_key',
  'your_gemini_api_key_here',
]);

export function isGeminiConfigured() {
  return Boolean(env.geminiApiKey && !PLACEHOLDER_KEYS.has(env.geminiApiKey.trim()));
}

export function getGeminiModelName() {
  return env.geminiModel || 'gemini-2.5-flash';
}

/**
 * Returns a configured GoogleGenAI client for server-side inference.
 * Throws 503 if GEMINI_API_KEY is missing (no fake AI fallback).
 */
export function getGeminiClient() {
  if (!isGeminiConfigured()) {
    const error = new Error('GEMINI_API_KEY is not configured in server/.env.');
    error.statusCode = 503;
    throw error;
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }

  return geminiClient;
}
