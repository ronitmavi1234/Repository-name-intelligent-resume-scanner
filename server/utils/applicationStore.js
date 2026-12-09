// ============================================================
// utils/applicationStore.js — Saved Jobs & Application Tracker Store
// ============================================================
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_FILE = path.join(DATA_DIR, 'applications.json');

export const APPLICATION_STATUSES = [
  'Saved',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
];

let cache = null;

async function ensureLoaded() {
  if (cache) return cache;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    cache = parsed && typeof parsed === 'object' ? parsed : { savedJobs: [], applications: [] };
  } catch {
    cache = { savedJobs: [], applications: [] };
  }
  return cache;
}

async function persist() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

export async function getSavedJobs(resumeId = null) {
  const store = await ensureLoaded();
  const list = store.savedJobs || [];
  if (!resumeId) return list;
  return list.filter((j) => !j.resumeId || j.resumeId === resumeId);
}

export async function saveJobItem(job, resumeId = null) {
  const store = await ensureLoaded();
  const list = store.savedJobs || [];
  const jobId = job.id || `${job.title}-${job.company}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const existing = list.find((j) => j.id === jobId);
  if (existing) {
    return existing;
  }

  const record = {
    ...job,
    id: jobId,
    resumeId: resumeId || null,
    savedAt: new Date().toISOString(),
  };

  store.savedJobs = [record, ...list].slice(0, 200);
  await persist();
  return record;
}

export async function removeSavedJob(jobId) {
  const store = await ensureLoaded();
  const before = (store.savedJobs || []).length;
  store.savedJobs = (store.savedJobs || []).filter((j) => j.id !== jobId);
  await persist();
  return { removed: store.savedJobs.length < before };
}

export async function getApplications(resumeId = null) {
  const store = await ensureLoaded();
  const list = store.applications || [];
  if (!resumeId) return list;
  return list.filter((a) => !a.resumeId || a.resumeId === resumeId);
}

export async function upsertApplication({
  id = null,
  resumeId = null,
  jobId = null,
  role,
  company,
  location = '',
  salary = '',
  source = '',
  applyUrl = '',
  status = 'Saved',
  applicationDate = '',
  notes = '',
}) {
  const store = await ensureLoaded();
  const list = store.applications || [];
  const validStatus = APPLICATION_STATUSES.includes(status) ? status : 'Saved';
  const now = new Date().toISOString();

  const existingIdx = id
    ? list.findIndex((a) => a.id === id)
    : jobId
    ? list.findIndex((a) => a.jobId === jobId)
    : -1;

  if (existingIdx >= 0) {
    list[existingIdx] = {
      ...list[existingIdx],
      role: role || list[existingIdx].role,
      company: company || list[existingIdx].company,
      location: location || list[existingIdx].location,
      salary: salary || list[existingIdx].salary,
      source: source || list[existingIdx].source,
      applyUrl: applyUrl || list[existingIdx].applyUrl,
      status: validStatus,
      applicationDate: applicationDate || list[existingIdx].applicationDate || now.slice(0, 10),
      notes: notes !== undefined ? notes : list[existingIdx].notes,
      updatedAt: now,
    };
    store.applications = list;
    await persist();
    return list[existingIdx];
  }

  const record = {
    id: crypto.randomUUID(),
    resumeId: resumeId || null,
    jobId: jobId || null,
    role: role || 'Untitled Role',
    company: company || 'Company not specified',
    location,
    salary,
    source,
    applyUrl,
    status: validStatus,
    applicationDate: applicationDate || now.slice(0, 10),
    notes: notes || '',
    createdAt: now,
    updatedAt: now,
  };

  store.applications = [record, ...list];
  await persist();
  return record;
}

export async function deleteApplication(id) {
  const store = await ensureLoaded();
  const before = (store.applications || []).length;
  store.applications = (store.applications || []).filter((a) => a.id !== id);
  await persist();
  return { deleted: store.applications.length < before };
}
