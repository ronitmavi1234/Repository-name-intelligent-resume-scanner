// ============================================================
// server.js — Express application entry point
// ============================================================
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import resumeRoutes from './routes/resumeRoutes.js';

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// --------------- Middleware ---------------

// Enable Cross-Origin Resource Sharing so the frontend can call us
app.use(cors());

// Parse incoming JSON payloads (e.g. for any future POST bodies)
app.use(express.json());

// Parse URL-encoded form data
app.use(express.urlencoded({ extended: true }));

// --------------- Routes ---------------

// Mount all resume-related routes under /api
app.use('/api', resumeRoutes);

// Simple health-check endpoint
app.get('/', (_req, res) => {
  res.json({
    message: 'Resume Analyzer API is running 🚀',
    endpoints: {
      uploadResume: 'POST /api/upload-resume',
      optimizeResume: 'POST /api/optimize-resume',
      heatmap: 'POST /api/heatmap',
      roadmapGenerate: 'POST /api/roadmap/generate',
      roadmapProgress: 'PATCH /api/roadmap/:roadmapId/progress',
      searchJobs: 'GET  /api/jobs?skills=skill1,skill2',
      rankings: 'GET  /api/rankings',
    },
  });
});

// --------------- Global Error Handler ---------------

// Catches any errors thrown inside route handlers or middleware
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('❌ Unhandled Error:', err.message || err);

  // Handle Multer-specific errors (file too large, wrong type, etc.)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      error: 'File size exceeds the 5 MB limit.',
    });
  }

  if (
    err.message === 'Only PDF files are allowed!' ||
    err.message === 'Only PDF and DOCX files are allowed!'
  ) {
    return res.status(400).json({
      success: false,
      error: err.message,
    });
  }

  // Generic server error
  res.status(500).json({
    success: false,
    error: 'Internal server error. Please try again later.',
  });
});

// --------------- Start Server ---------------

app.listen(PORT, () => {
  console.log(`\n🟢  Resume Analyzer server listening on http://localhost:${PORT}`);
  console.log(`   Health check  → GET  /`);
  console.log(`   Upload resume → POST /api/upload-resume`);
  console.log(`   Search jobs   → GET  /api/jobs?skills=javascript,react\n`);
});
