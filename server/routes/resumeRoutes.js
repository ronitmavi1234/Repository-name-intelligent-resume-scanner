// ============================================================
// routes/resumeRoutes.js — API route definitions
// ============================================================
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { uploadAndAnalyze, getJobs, getCandidateRankings } from '../controllers/resumeController.js';
import { handleOptimizeResume } from '../controllers/optimizeController.js';

const router = Router();

// --------------- Multer Configuration ---------------

// Storage: save uploaded files to ./uploads with a unique timestamped name
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, './uploads');
  },
  filename: (_req, file, cb) => {
    // Create a unique filename: timestamp-originalname
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

// File filter: only accept PDF files
const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === '.pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed!'), false);
  }
};

// Multer instance with 5 MB size limit
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// --------------- Route Definitions ---------------

/**
 * POST /api/upload-resume
 * Accepts a single PDF file (field name: "resume"),
 * analyzes it, and returns structured results + job matches.
 */
router.post('/upload-resume', upload.single('resume'), uploadAndAnalyze);

/**
 * POST /api/optimize-resume
 * Accepts target job description + current resume data (or PDF),
 * calculates Job Match Score and optimization recommendations.
 */
router.post('/optimize-resume', upload.single('resume'), handleOptimizeResume);

/**
 * GET /api/jobs?skills=javascript,react,node
 * Searches the Adzuna job board for positions matching the given skills.
 */
router.get('/jobs', getJobs);

/**
 * GET /api/rankings
 * Returns all analyzed candidates ranked by ATS score (highest first).
 */
router.get('/rankings', getCandidateRankings);

export default router;

