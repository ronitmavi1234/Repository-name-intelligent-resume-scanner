// ============================================================
// controllers/skillsController.js — Skills Recommendation & Learning Tracker
// ============================================================
import { generateRecommendedSkills } from '../utils/skillRecommendationService.js';
import { searchSkillTutorials } from '../utils/youtubeService.js';
import { getSkillLearningTracker, upsertSkillLearningItem } from '../utils/skillLearningStore.js';
import { getResumeRecord } from '../utils/resumeStore.js';

/**
 * POST /api/skills/recommend
 */
export const recommendSkills = async (req, res, next) => {
  try {
    const { resumeId = null, resumeText: bodyText = '', analysis: bodyAnalysis = {}, targetRole = '' } = req.body || {};

    let resumeText = typeof bodyText === 'string' ? bodyText : '';
    let analysis = bodyAnalysis && typeof bodyAnalysis === 'object' ? bodyAnalysis : {};

    if (resumeId) {
      const stored = await getResumeRecord(resumeId);
      if (stored) {
        resumeText = resumeText || stored.resumeText || '';
        analysis = Object.keys(analysis).length > 0 ? analysis : (stored.analysis || {});
      }
    }

    const result = await generateRecommendedSkills({
      resumeId,
      resumeText,
      analysis,
      targetRole,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('❌ recommendSkills error:', error.message);
    next(error);
  }
};

/**
 * GET /api/skills/youtube?skill=PyTorch&level=beginner
 */
export const getSkillYoutubeTutorials = async (req, res, next) => {
  try {
    const { skill, level = 'beginner' } = req.query;
    if (!skill || !String(skill).trim()) {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "skill" is required.',
      });
    }

    const tutorials = await searchSkillTutorials(String(skill).trim(), level);
    return res.status(200).json({
      success: true,
      ...tutorials,
    });
  } catch (error) {
    console.error('❌ getSkillYoutubeTutorials error:', error.message);
    next(error);
  }
};

/**
 * GET /api/skills/learning-progress?resumeId=...
 */
export const getLearningProgress = async (req, res, next) => {
  try {
    const resumeId = req.query.resumeId || 'default';
    const tracker = await getSkillLearningTracker(resumeId);
    return res.status(200).json({
      success: true,
      tracker,
    });
  } catch (error) {
    console.error('❌ getLearningProgress error:', error.message);
    next(error);
  }
};

/**
 * POST /api/skills/learning-progress
 */
export const updateLearningProgress = async (req, res, next) => {
  try {
    const {
      resumeId = 'default',
      action = 'upsert',
      skillName,
      status = 'Not Started',
      category = '',
      targetRole = '',
      estimatedDuration = '',
    } = req.body || {};

    if (!skillName || !String(skillName).trim()) {
      return res.status(400).json({
        success: false,
        error: 'skillName is required.',
      });
    }

    const tracker = await upsertSkillLearningItem(resumeId, {
      action,
      skillName,
      status,
      category,
      targetRole,
      estimatedDuration,
    });

    return res.status(200).json({
      success: true,
      tracker,
    });
  } catch (error) {
    console.error('❌ updateLearningProgress error:', error.message);
    next(error);
  }
};
