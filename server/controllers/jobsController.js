// ============================================================
// controllers/jobsController.js — Live Job Portal, Matching & Tracker
// ============================================================
import { searchLiveJobs, getJobById } from '../utils/jobSearchService.js';
import { matchResumeToJob } from '../utils/jobMatchingService.js';
import { getResumeRecord } from '../utils/resumeStore.js';
import { getProviderStatus } from '../utils/envStatus.js';
import {
  getSavedJobs,
  saveJobItem,
  removeSavedJob,
  getApplications,
  upsertApplication,
  deleteApplication,
} from '../utils/applicationStore.js';

async function resolveResumeContext({ resumeId, resumeText, analysis, preferredLocation }) {
  if (resumeId) {
    const stored = await getResumeRecord(resumeId);
    if (stored) {
      return {
        resumeText: resumeText || stored.resumeText || '',
        analysis: analysis && Object.keys(analysis).length > 0 ? analysis : (stored.analysis || {}),
        heatmap: stored.heatmap || null,
        preferredLocation: preferredLocation || '',
      };
    }
  }
  if ((resumeText && resumeText.trim()) || (analysis && Object.keys(analysis).length > 0)) {
    return {
      resumeText: resumeText || '',
      analysis: analysis || {},
      heatmap: null,
      preferredLocation: preferredLocation || '',
    };
  }
  return null;
}

/**
 * GET /api/jobs/search
 */
export const searchJobsPortal = async (req, res, next) => {
  try {
    const {
      q = '',
      role = '',
      location = '',
      workMode = '',
      experienceLevel = '',
      employmentType = '',
      salaryMin = 0,
      skills = '',
      company = '',
      datePosted = '',
      source = '',
      sortBy = 'relevance',
      page = 1,
      limit = 12,
      resumeId = '',
      matchToResume = 'false',
    } = req.query;

    const resumeContext = await resolveResumeContext({
      resumeId: resumeId || null,
      preferredLocation: location,
    });

    const result = await searchLiveJobs({
      query: q || role,
      location,
      skills,
      workMode,
      experienceLevel,
      employmentType,
      salaryMin: Number(salaryMin) || 0,
      company,
      datePosted,
      source,
      sortBy,
      page: Number(page) || 1,
      limit: Number(limit) || 12,
      resumeContext,
      matchToResume: matchToResume === 'true',
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('❌ searchJobsPortal error:', error.message);
    next(error);
  }
};

/**
 * GET /api/jobs/recommended?resumeId=...
 */
export const getRecommendedJobs = async (req, res, next) => {
  try {
    const { resumeId = '', location = '', limit = 9 } = req.query;
    const resumeContext = await resolveResumeContext({
      resumeId: resumeId || null,
      preferredLocation: location,
    });

    const topSkills = resumeContext?.analysis?.skills?.slice(0, 3) || [];
    const targetRole = resumeContext?.analysis?.recommendedRoles?.[0] || '';

    const result = await searchLiveJobs({
      query: targetRole || topSkills.join(' '),
      skills: topSkills,
      location,
      limit: Number(limit) || 9,
      resumeContext,
      matchToResume: Boolean(resumeContext),
      sortBy: resumeContext ? 'compatibility' : 'relevance',
    });

    return res.status(200).json({
      success: true,
      bestCareerMatches: (result.jobs || []).slice(0, 5),
      ...result,
    });
  } catch (error) {
    console.error('❌ getRecommendedJobs error:', error.message);
    next(error);
  }
};

/**
 * GET /api/jobs/:id
 */
export const fetchJobDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const job = getJobById(id);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job listing details not found in active cache. Please re-run search.',
      });
    }

    return res.status(200).json({
      success: true,
      job,
    });
  } catch (error) {
    console.error('❌ fetchJobDetail error:', error.message);
    next(error);
  }
};

/**
 * POST /api/jobs/match
 */
export const matchJobsWithResume = async (req, res, next) => {
  try {
    const { resumeId = null, resumeText = '', analysis = {}, job, jobs = [], weights = {}, preferredLocation = '' } = req.body || {};
    const resumeContext = await resolveResumeContext({ resumeId, resumeText, analysis, preferredLocation });

    if (!resumeContext) {
      return res.status(400).json({
        success: false,
        error: 'Resume context (resumeId, resumeText, or analysis) is required.',
      });
    }

    if (job) {
      const match = matchResumeToJob(resumeContext, job, weights);
      return res.status(200).json({
        success: true,
        match,
        job: { ...job, match },
      });
    }

    const matchedJobs = (Array.isArray(jobs) ? jobs : []).map((item) => ({
      ...item,
      match: matchResumeToJob(resumeContext, item, weights),
    }));

    return res.status(200).json({
      success: true,
      jobs: matchedJobs.sort((a, b) => (b.match?.compatibilityScore || 0) - (a.match?.compatibilityScore || 0)),
    });
  } catch (error) {
    console.error('❌ matchJobsWithResume error:', error.message);
    next(error);
  }
};

/**
 * Saved Jobs endpoints
 */
export const listSavedJobs = async (req, res, next) => {
  try {
    const savedJobs = await getSavedJobs(req.query.resumeId || null);
    return res.status(200).json({ success: true, savedJobs });
  } catch (error) {
    next(error);
  }
};

export const saveJob = async (req, res, next) => {
  try {
    const { job, resumeId = null } = req.body || {};
    if (!job || !job.title) {
      return res.status(400).json({ success: false, error: 'Valid job object with title is required.' });
    }
    const saved = await saveJobItem(job, resumeId);
    const savedJobs = await getSavedJobs(resumeId);
    return res.status(201).json({ success: true, savedJob: saved, savedJobs });
  } catch (error) {
    next(error);
  }
};

export const deleteSavedJob = async (req, res, next) => {
  try {
    const result = await removeSavedJob(req.params.jobId);
    const savedJobs = await getSavedJobs(req.query.resumeId || null);
    return res.status(200).json({ success: true, ...result, savedJobs });
  } catch (error) {
    next(error);
  }
};

/**
 * Application Tracker endpoints
 */
export const listApplications = async (req, res, next) => {
  try {
    const applications = await getApplications(req.query.resumeId || null);
    return res.status(200).json({ success: true, applications });
  } catch (error) {
    next(error);
  }
};

export const createOrUpdateApplication = async (req, res, next) => {
  try {
    const payload = req.body || {};
    if (!payload.role && !payload.id) {
      return res.status(400).json({ success: false, error: 'role is required to track an application.' });
    }
    const application = await upsertApplication(payload);
    const applications = await getApplications(payload.resumeId || null);
    return res.status(200).json({ success: true, application, applications });
  } catch (error) {
    next(error);
  }
};

export const patchApplication = async (req, res, next) => {
  try {
    const application = await upsertApplication({ ...(req.body || {}), id: req.params.id });
    const applications = await getApplications(req.body?.resumeId || null);
    return res.status(200).json({ success: true, application, applications });
  } catch (error) {
    next(error);
  }
};

export const removeApplication = async (req, res, next) => {
  try {
    const result = await deleteApplication(req.params.id);
    const applications = await getApplications(req.query.resumeId || null);
    return res.status(200).json({ success: true, ...result, applications });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/system/providers
 */
export const getSystemProviderStatus = (_req, res) => {
  res.status(200).json({
    success: true,
    providers: getProviderStatus(),
  });
};
