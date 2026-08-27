// ============================================================
// controllers/resumeController.js — Request handlers
// ============================================================
import fs from 'fs/promises';
import { parsePDF } from '../utils/pdfParser.js';
import { analyzeResume } from '../utils/openaiService.js';
import { searchJobs } from '../utils/jobService.js';
import { classifyResume } from '../utils/nlpClassifier.js';
import { predictFutureJobs } from '../utils/openaiService.js';
import { addCandidate, getRankings } from '../utils/candidateStore.js';

/**
 * POST /api/upload-resume
 *
 * Workflow:
 *  1. Validate that a file was uploaded
 *  2. Extract text from the PDF
 *  3. Send text to OpenAI for analysis
 *  4. Pick top skills from the analysis and search Adzuna for jobs
 *  5. Clean up the uploaded file from disk
 *  6. Return combined JSON response
 */
export const uploadAndAnalyze = async (req, res, next) => {
  try {
    // --- 1. Validate uploaded file ---
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded. Please upload a PDF resume.',
      });
    }

    const filePath = req.file.path;
    console.log(`📄 Received file: ${req.file.originalname} (${(req.file.size / 1024).toFixed(1)} KB)`);

    // --- 2. Extract text from the PDF ---
    const resumeText = await parsePDF(filePath);

    if (!resumeText || resumeText.trim().length === 0) {
      // Clean up the file before returning
      await safeDelete(filePath);
      return res.status(400).json({
        success: false,
        error: 'Could not extract text from the PDF. The file may be image-based or empty.',
      });
    }

    console.log(`📝 Extracted ${resumeText.length} characters from PDF`);

    // --- 3. Analyze resume with OpenAI ---
    const analysis = await analyzeResume(resumeText);
    console.log(`🤖 Analysis complete — ATS Score: ${analysis.atsScore}`);

    // --- 3b. NLP Classification ---
    const classification = classifyResume(resumeText);
    console.log(`🏷️  Classification: ${classification.primaryCategory} (${classification.confidence}%)`);

    // --- 3c. Future Jobs Prediction ---
    const futureJobs = await predictFutureJobs(analysis.skills, analysis.recommendedRoles);
    console.log(`🚀 Predicted ${futureJobs.length} future job(s)`);

    // --- 4. Search for matching jobs ---
    // Pick up to the first 3 skills from the analysis to use as search terms
    const topSkills = (analysis.skills || []).slice(0, 3);
    const jobs = await searchJobs(topSkills);
    console.log(`💼 Found ${jobs.length} matching job(s)`);

    // --- 5b. Store candidate for ranking ---
    addCandidate(analysis, classification);

    // --- 5. Clean up uploaded file ---
    await safeDelete(filePath);

    // --- 6. Return combined response ---
    return res.status(200).json({
      success: true,
      analysis,
      classification,
      futureJobs,
      jobs,
    });
  } catch (error) {
    console.error('❌ uploadAndAnalyze error:', error.message);

    // Attempt to clean up the file even on error
    if (req.file?.path) {
      await safeDelete(req.file.path);
    }

    // Delegate to the global error handler
    next(error);
  }
};

/**
 * GET /api/jobs?skills=javascript,react,node
 *
 * Searches Adzuna for job listings matching the provided skills.
 */
export const getJobs = async (req, res, next) => {
  try {
    const { skills } = req.query;

    if (!skills) {
      return res.status(400).json({
        success: false,
        error: 'Missing required query parameter: skills (comma-separated list).',
      });
    }

    // Split the comma-separated string into an array
    const skillsArray = skills.split(',').map((s) => s.trim()).filter(Boolean);

    if (skillsArray.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide at least one skill.',
      });
    }

    const jobs = await searchJobs(skillsArray);

    return res.status(200).json({
      success: true,
      jobs,
    });
  } catch (error) {
    console.error('❌ getJobs error:', error.message);
    next(error);
  }
};

/**
 * GET /api/rankings
 *
 * Returns all analyzed candidates ranked by ATS score.
 */
export const getCandidateRankings = async (_req, res, next) => {
  try {
    const rankings = getRankings();
    return res.status(200).json({
      success: true,
      ...rankings,
    });
  } catch (error) {
    console.error('❌ getCandidateRankings error:', error.message);
    next(error);
  }
};

// --------------- Helpers ---------------

/**
 * Safely delete a file — logs a warning instead of throwing if deletion fails.
 */
async function safeDelete(filePath) {
  try {
    await fs.unlink(filePath);
    console.log(`🗑️  Cleaned up: ${filePath}`);
  } catch (err) {
    console.warn(`⚠️  Could not delete file ${filePath}:`, err.message);
  }
}
