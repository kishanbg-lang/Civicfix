import { analyzeComplaint } from '../services/geminiService.js';

export async function analyzeComplaintHandler(req, res, next) {
  try {
    const { title, description, category, location } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        error: 'Complaint title is required for AI analysis.',
      });
    }

    if (!description || !String(description).trim()) {
      return res.status(400).json({
        error: 'Complaint description is required for AI analysis.',
      });
    }

    const aiAnalysis = await analyzeComplaint(title, description, location, {
      category,
    });

    return res.status(200).json({ aiAnalysis });
  } catch (err) {
    return next(err);
  }
}
