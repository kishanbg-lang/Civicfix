/**
 * Placeholder Gemini AI analysis service.
 * Future implementation will call @google/genai via getGeminiClient()
 * to recommend priority, department, and issue summary.
 * No fake/mock AI outputs are generated here.
 */
export async function analyzeComplaint(/* { title, description, category, location } */) {
  const error = new Error('Gemini complaint analysis service is not implemented yet.');
  error.statusCode = 501;
  throw error;
}
