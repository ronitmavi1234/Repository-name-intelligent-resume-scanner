// ============================================================
// controllers/heatmapController.js — Resume Heatmap API handlers
// ============================================================
import { analyzeResumeHeatmap } from '../utils/heatmapService.js';
import { getResumeRecord, updateResumeRecord } from '../utils/resumeStore.js';

/**
 * POST /api/heatmap
 * Accepts { resumeId } or { resumeText, analysis }.
 * Avoids re-parsing PDF/DOCX by reusing stored extracted text & analysis.
 */
export const generateHeatmap = async (req, res, next) => {
  try {
    const { resumeId, resumeText: bodyText, analysis: bodyAnalysis, forceRefresh } = req.body || {};

    let resumeText = typeof bodyText === 'string' ? bodyText : '';
    let analysis = bodyAnalysis && typeof bodyAnalysis === 'object' ? bodyAnalysis : {};

    if (resumeId) {
      const record = await getResumeRecord(resumeId);
      if (record) {
        if (record.heatmap && !forceRefresh) {
          return res.status(200).json({
            success: true,
            resumeId,
            heatmap: record.heatmap,
          });
        }
        resumeText = resumeText || record.resumeText || '';
        analysis = Object.keys(analysis).length > 0 ? analysis : (record.analysis || {});
      }
    }

    if (!resumeText.trim() && (!analysis || Object.keys(analysis).length === 0)) {
      return res.status(400).json({
        success: false,
        error: 'Resume content or valid resumeId is required to generate the heatmap.',
      });
    }

    // If only structured analysis exists (e.g., from legacy cached localStorage), synthesize minimal text representation
    if (!resumeText.trim() && analysis) {
      resumeText = [
        analysis.name || '',
        analysis.resumeSummary ? `Summary\n${analysis.resumeSummary}` : '',
        Array.isArray(analysis.skills) && analysis.skills.length ? `Technical Skills\n${analysis.skills.join(', ')}` : '',
        Array.isArray(analysis.education) && analysis.education.length ? `Education\n${analysis.education.join('\n')}` : '',
        analysis.experience ? `Work Experience\n${analysis.experience}` : '',
      ].filter(Boolean).join('\n\n');
    }

    const heatmap = await analyzeResumeHeatmap({ resumeText, analysis });

    if (resumeId) {
      await updateResumeRecord(resumeId, { heatmap });
    }

    return res.status(200).json({
      success: true,
      resumeId: resumeId || null,
      heatmap,
    });
  } catch (error) {
    console.error('❌ generateHeatmap error:', error.message);
    next(error);
  }
};

/**
 * GET /api/heatmap/:resumeId
 * Returns the Resume Heatmap for an already uploaded & parsed resume.
 */
export const getHeatmapByResumeId = async (req, res, next) => {
  try {
    const { resumeId } = req.params;
    const record = await getResumeRecord(resumeId);

    if (!record) {
      return res.status(404).json({
        success: false,
        error: 'Resume record not found. Please upload your resume again.',
      });
    }

    if (record.heatmap) {
      return res.status(200).json({
        success: true,
        resumeId,
        heatmap: record.heatmap,
      });
    }

    const heatmap = await analyzeResumeHeatmap({
      resumeText: record.resumeText,
      analysis: record.analysis,
    });
    await updateResumeRecord(resumeId, { heatmap });

    return res.status(200).json({
      success: true,
      resumeId,
      heatmap,
    });
  } catch (error) {
    console.error('❌ getHeatmapByResumeId error:', error.message);
    next(error);
  }
};
