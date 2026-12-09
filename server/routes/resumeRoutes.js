// ============================================================
// routes/resumeRoutes.js — API route definitions
// ============================================================
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { uploadAndAnalyze, getJobs, getCandidateRankings } from '../controllers/resumeController.js';
import { handleOptimizeResume } from '../controllers/optimizeController.js';
import { generateHeatmap, getHeatmapByResumeId } from '../controllers/heatmapController.js';
import {
  createCareerRoadmap,
  fetchRoadmapById,
  fetchRoadmapByResumeId,
  updateRoadmapProgress,
} from '../controllers/roadmapController.js';
import {
  recommendSkills,
  getSkillYoutubeTutorials,
  getLearningProgress,
  updateLearningProgress,
} from '../controllers/skillsController.js';
import { getEmergingRoles, analyzeCareerRoles } from '../controllers/careerController.js';
import {
  searchJobsPortal,
  getRecommendedJobs,
  fetchJobDetail,
  matchJobsWithResume,
  listSavedJobs,
  saveJob,
  deleteSavedJob,
  listApplications,
  createOrUpdateApplication,
  patchApplication,
  removeApplication,
  getSystemProviderStatus,
} from '../controllers/jobsController.js';
import { createRateLimiter } from '../utils/apiCache.js';

const router = Router();
const externalApiLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 60 });

// --------------- Multer Configuration ---------------

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, './uploads');
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === '.pdf' || ext === '.docx') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF and DOCX files are allowed!'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// --------------- Core Resume & ATS Routes ---------------

router.post('/upload-resume', upload.single('resume'), uploadAndAnalyze);
router.post('/optimize-resume', upload.single('resume'), handleOptimizeResume);
router.post('/resume/optimize-for-job', upload.single('resume'), handleOptimizeResume);
router.get('/rankings', getCandidateRankings);

// --------------- Resume Heatmap Routes ---------------

router.post('/heatmap', generateHeatmap);
router.get('/heatmap/:resumeId', getHeatmapByResumeId);

// --------------- Career Roadmap Routes ---------------

router.post('/roadmap/generate', createCareerRoadmap);
router.get('/roadmap/by-resume/:resumeId', fetchRoadmapByResumeId);
router.get('/roadmap/:roadmapId', fetchRoadmapById);
router.patch('/roadmap/:roadmapId/progress', updateRoadmapProgress);

// --------------- Intelligent Skills & YouTube Routes ---------------

router.post('/skills/recommend', recommendSkills);
router.get('/skills/youtube', externalApiLimiter, getSkillYoutubeTutorials);
router.get('/skills/learning-progress', getLearningProgress);
router.post('/skills/learning-progress', updateLearningProgress);

// --------------- Emerging Career Trends Routes ---------------

router.get('/career/emerging-roles', externalApiLimiter, getEmergingRoles);
router.post('/career/role-analysis', externalApiLimiter, analyzeCareerRoles);

// --------------- Live Job Discovery, Matching & Tracker Routes ---------------

router.get('/jobs', externalApiLimiter, getJobs);
router.get('/jobs/search', externalApiLimiter, searchJobsPortal);
router.get('/jobs/recommended', externalApiLimiter, getRecommendedJobs);
router.get('/jobs/saved', listSavedJobs);
router.post('/jobs/saved', saveJob);
router.delete('/jobs/saved/:jobId', deleteSavedJob);
router.get('/jobs/:id', fetchJobDetail);
router.post('/jobs/match', matchJobsWithResume);

router.get('/applications', listApplications);
router.post('/applications', createOrUpdateApplication);
router.patch('/applications/:id', patchApplication);
router.delete('/applications/:id', removeApplication);

router.get('/system/providers', getSystemProviderStatus);

export default router;
