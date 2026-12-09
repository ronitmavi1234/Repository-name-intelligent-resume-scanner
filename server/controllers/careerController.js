// ============================================================
// controllers/careerController.js — Emerging Career Discovery Endpoints
// ============================================================
import { discoverEmergingRoles } from '../utils/careerTrendService.js';
import { getResumeRecord } from '../utils/resumeStore.js';

/**
 * GET /api/career/emerging-roles?resumeId=...&targetRole=...&refresh=true
 */
export const getEmergingRoles = async (req, res, next) => {
  try {
    const { resumeId = null, targetRole = '', refresh } = req.query;
    let resumeText = '';
    let analysis = {};

    if (resumeId) {
      const stored = await getResumeRecord(resumeId);
      if (stored) {
        resumeText = stored.resumeText || '';
        analysis = stored.analysis || {};
      }
    }

    const intel = await discoverEmergingRoles({
      resumeId,
      resumeText,
      analysis,
      targetRole,
      forceRefresh: refresh === 'true',
    });

    return res.status(200).json({
      success: true,
      ...intel,
    });
  } catch (error) {
    console.error('❌ getEmergingRoles error:', error.message);
    next(error);
  }
};

/**
 * POST /api/career/role-analysis
 */
export const analyzeCareerRoles = async (req, res, next) => {
  try {
    const {
      resumeId = null,
      resumeText: bodyText = '',
      analysis: bodyAnalysis = {},
      targetRole = '',
      forceRefresh = false,
    } = req.body || {};

    let resumeText = typeof bodyText === 'string' ? bodyText : '';
    let analysis = bodyAnalysis && typeof bodyAnalysis === 'object' ? bodyAnalysis : {};

    if (resumeId) {
      const stored = await getResumeRecord(resumeId);
      if (stored) {
        resumeText = resumeText || stored.resumeText || '';
        analysis = Object.keys(analysis).length > 0 ? analysis : (stored.analysis || {});
      }
    }

    const intel = await discoverEmergingRoles({
      resumeId,
      resumeText,
      analysis,
      targetRole,
      forceRefresh: Boolean(forceRefresh),
    });

    return res.status(200).json({
      success: true,
      ...intel,
    });
  } catch (error) {
    console.error('❌ analyzeCareerRoles error:', error.message);
    next(error);
  }
};
