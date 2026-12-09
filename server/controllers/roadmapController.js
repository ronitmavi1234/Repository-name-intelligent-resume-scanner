// ============================================================
// controllers/roadmapController.js — Career Roadmap API handlers
// ============================================================
import {
  generateCareerRoadmap,
  EXPERIENCE_LEVELS,
  LEARNING_DURATIONS,
} from '../utils/roadmapService.js';
import {
  saveRoadmap,
  getRoadmapById,
  getLatestRoadmapByResumeId,
  updateRoadmapTaskProgress,
} from '../utils/roadmapStore.js';
import { getResumeRecord } from '../utils/resumeStore.js';

/**
 * POST /api/roadmap/generate
 * Generates and persists a personalized 5-phase career roadmap.
 */
export const createCareerRoadmap = async (req, res, next) => {
  try {
    const {
      resumeId = null,
      resumeText: bodyText = '',
      analysis: bodyAnalysis = {},
      heatmap: bodyHeatmap = null,
      targetRole,
      experienceLevel = 'Beginner',
      duration = '3 months',
      industry = '',
    } = req.body || {};

    if (!targetRole || typeof targetRole !== 'string' || targetRole.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid target job role (at least 2 characters).',
      });
    }

    if (experienceLevel && !EXPERIENCE_LEVELS.includes(experienceLevel)) {
      return res.status(400).json({
        success: false,
        error: `Experience level must be one of: ${EXPERIENCE_LEVELS.join(', ')}.`,
      });
    }

    if (duration && !LEARNING_DURATIONS.includes(duration)) {
      return res.status(400).json({
        success: false,
        error: `Learning duration must be one of: ${LEARNING_DURATIONS.join(', ')}.`,
      });
    }

    let resumeText = typeof bodyText === 'string' ? bodyText : '';
    let analysis = bodyAnalysis && typeof bodyAnalysis === 'object' ? bodyAnalysis : {};
    let heatmap = bodyHeatmap;

    // Reuse already-parsed resume record on the server whenever resumeId is supplied
    if (resumeId) {
      const stored = await getResumeRecord(resumeId);
      if (stored) {
        resumeText = resumeText || stored.resumeText || '';
        analysis = Object.keys(analysis).length > 0 ? analysis : (stored.analysis || {});
        heatmap = heatmap || stored.heatmap || null;
      }
    }

    const generated = await generateCareerRoadmap({
      resumeId,
      resumeText,
      analysis,
      heatmap,
      targetRole: targetRole.trim(),
      experienceLevel,
      duration,
      industry: typeof industry === 'string' ? industry.trim() : '',
    });

    const saved = await saveRoadmap(generated);

    return res.status(201).json({
      success: true,
      roadmap: saved,
    });
  } catch (error) {
    console.error('❌ createCareerRoadmap error:', error.message);
    next(error);
  }
};

/**
 * GET /api/roadmap/:roadmapId
 * Fetches a persisted roadmap with current progress.
 */
export const fetchRoadmapById = async (req, res, next) => {
  try {
    const { roadmapId } = req.params;
    const roadmap = await getRoadmapById(roadmapId);

    if (!roadmap) {
      return res.status(404).json({
        success: false,
        error: 'Career roadmap not found.',
      });
    }

    return res.status(200).json({
      success: true,
      roadmap,
    });
  } catch (error) {
    console.error('❌ fetchRoadmapById error:', error.message);
    next(error);
  }
};

/**
 * GET /api/roadmap/by-resume/:resumeId
 * Fetches the latest persisted roadmap generated for a given resumeId.
 */
export const fetchRoadmapByResumeId = async (req, res, next) => {
  try {
    const { resumeId } = req.params;
    const roadmap = await getLatestRoadmapByResumeId(resumeId);

    return res.status(200).json({
      success: true,
      roadmap: roadmap || null,
    });
  } catch (error) {
    console.error('❌ fetchRoadmapByResumeId error:', error.message);
    next(error);
  }
};

/**
 * PATCH /api/roadmap/:roadmapId/progress
 * Toggles/updates task completion state and persists progress.
 */
export const updateRoadmapProgress = async (req, res, next) => {
  try {
    const { roadmapId } = req.params;
    const { taskId, completed, taskUpdates } = req.body || {};

    if (!taskId && !Array.isArray(taskUpdates)) {
      return res.status(400).json({
        success: false,
        error: 'Either taskId or taskUpdates array is required.',
      });
    }

    const updated = await updateRoadmapTaskProgress(roadmapId, {
      taskId,
      completed,
      taskUpdates,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'Career roadmap not found.',
      });
    }

    return res.status(200).json({
      success: true,
      roadmap: updated,
    });
  } catch (error) {
    console.error('❌ updateRoadmapProgress error:', error.message);
    next(error);
  }
};
