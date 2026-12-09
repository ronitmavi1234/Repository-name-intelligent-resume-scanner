// ============================================================
// utils/resumeStore.js — Persistent store for parsed resume records
// ============================================================
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const RESUMES_FILE = path.join(DATA_DIR, 'resumes.json');

let cache = null;

async function ensureStoreLoaded() {
  if (cache) return cache;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(RESUMES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    cache = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    cache = {};
  }
  return cache;
}

async function persistStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(RESUMES_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

/**
 * Saves an analyzed resume record so downstream features (Heatmap, Roadmap,
 * Optimize) can reuse extracted text & structured profile without re-parsing.
 */
export async function saveResumeRecord({ resumeText, analysis, classification, heatmap, fileType }) {
  const store = await ensureStoreLoaded();
  const resumeId = crypto.randomUUID();
  const record = {
    resumeId,
    fileType: fileType || 'pdf',
    resumeText,
    analysis,
    classification,
    heatmap: heatmap || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  store[resumeId] = record;

  // Keep store bounded to latest 100 entries so local JSON stays lightweight
  const keys = Object.keys(store);
  if (keys.length > 100) {
    const sorted = keys.sort((a, b) => new Date(store[a].createdAt) - new Date(store[b].createdAt));
    for (const oldKey of sorted.slice(0, keys.length - 100)) {
      delete store[oldKey];
    }
  }

  await persistStore();
  return record;
}

/**
 * Retrieves a stored resume record by ID.
 */
export async function getResumeRecord(resumeId) {
  if (!resumeId) return null;
  const store = await ensureStoreLoaded();
  return store[resumeId] || null;
}

/**
 * Updates cached heatmap (or other derived fields) for an existing resume record.
 */
export async function updateResumeRecord(resumeId, updates) {
  if (!resumeId) return null;
  const store = await ensureStoreLoaded();
  if (!store[resumeId]) return null;
  store[resumeId] = {
    ...store[resumeId],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  await persistStore();
  return store[resumeId];
}
