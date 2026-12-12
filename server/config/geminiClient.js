import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';

let geminiClient = null;

/**
 * Returns a configured GoogleGenAI client for server-side inference.
 * Throws if GEMINI_API_KEY is missing (no fake AI fallback).
 */
export function getGeminiClient() {
  if (!env.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server/.env.');
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }

  return geminiClient;
}
