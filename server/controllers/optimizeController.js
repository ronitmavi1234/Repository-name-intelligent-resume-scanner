// ============================================================
// controllers/optimizeController.js — Optimization request handler
// ============================================================
import fs from 'fs/promises';
import { parseResumeFile } from '../utils/pdfParser.js';
import { analyzeResume } from '../utils/openaiService.js';
import { optimizeResume } from '../utils/optimizeService.js';
import { getResumeRecord } from '../utils/resumeStore.js';

export const handleOptimizeResume = async (req, res, next) => {
  let tempFilePath = null;
  try {
    let jobTitle = req.body.jobTitle || '';
    let jobDescription = req.body.jobDescription || '';
    let resumeText = req.body.resumeText || '';
    const resumeId = req.body.resumeId || '';
    let analysis = {};

    if (req.body.analysis) {
      try {
        analysis = typeof req.body.analysis === 'string' ? JSON.parse(req.body.analysis) : req.body.analysis;
      } catch (err) {
        console.warn('⚠️ Could not parse analysis payload, defaulting to empty object');
      }
    }

    // Reuse previously extracted resume text/analysis when resumeId is supplied
    if (resumeId && (!resumeText || resumeText.trim().length === 0)) {
      const stored = await getResumeRecord(resumeId);
      if (stored) {
        resumeText = stored.resumeText || resumeText;
        if (!analysis || Object.keys(analysis).length === 0) {
          analysis = stored.analysis || {};
        }
      }
    }

    // Check if a PDF/DOCX file was uploaded with the request
    if (req.file) {
      tempFilePath = req.file.path;
      console.log(`📄 Received resume file for optimization: ${req.file.originalname}`);
      
      const extractedText = await parseResumeFile(tempFilePath, req.file.originalname);
      if (extractedText && extractedText.trim().length > 0) {
        resumeText = extractedText;
        analysis = await analyzeResume(resumeText);
      }
    }

    if (!jobDescription || jobDescription.trim().length === 0) {
      if (tempFilePath) await safeDelete(tempFilePath);
      return res.status(400).json({
        success: false,
        error: 'Job description is required to run optimization analysis.'
      });
    }

    if (!resumeText || resumeText.trim().length === 0) {
      if (!analysis.skills || analysis.skills.length === 0) {
        if (tempFilePath) await safeDelete(tempFilePath);
        return res.status(400).json({
          success: false,
          error: 'No resume text or valid analysis data provided. Please upload your resume first.'
        });
      }
    }

    console.log(`🎯 Running Job Optimization for role: "${jobTitle || 'Target Role'}"`);

    const result = await optimizeResume({
      resumeText,
      analysis,
      jobTitle,
      jobDescription
    });

    if (tempFilePath) {
      await safeDelete(tempFilePath);
    }

    return res.status(200).json({
      success: true,
      optimization: result
    });
  } catch (error) {
    console.error('❌ handleOptimizeResume error:', error.message);
    if (tempFilePath) {
      await safeDelete(tempFilePath);
    }
    next(error);
  }
};

async function safeDelete(filePath) {
  try {
    await fs.unlink(filePath);
  } catch (err) {
    console.warn(`⚠️ Could not delete file ${filePath}:`, err.message);
  }
}
