// ============================================================
// utils/skillLearningStore.js — Persistent Skill Learning Tracker
// ============================================================
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_FILE = path.join(DATA_DIR, 'skillLearning.json');

export const LEARNING_STATUSES = ['Not Started', 'In Progress', 'Completed'];

let cache = null;

async function ensureLoaded() {
  if (cache) return cache;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    cache = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    cache = {};
  }
  return cache;
}

async function persist() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

function summarize(items = []) {
  const total = items.length;
  const completed = items.filter((i) => i.status === 'Completed').length;
  const inProgress = items.filter((i) => i.status === 'In Progress').length;
  const notStarted = items.filter((i) => i.status === 'Not Started').length;
  const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, inProgress, notStarted, completionPercentage };
}

export async function getSkillLearningTracker(resumeId = 'default') {
  const store = await ensureLoaded();
  const key = resumeId || 'default';
  const items = Array.isArray(store[key]) ? store[key] : [];
  return {
    resumeId: key,
    items,
    summary: summarize(items),
  };
}

export async function upsertSkillLearningItem(resumeId = 'default', { action = 'upsert', skillName, status = 'Not Started', category = '', targetRole = '', estimatedDuration = '' }) {
  const store = await ensureLoaded();
  const key = resumeId || 'default';
  const items = Array.isArray(store[key]) ? [...store[key]] : [];
  const cleanName = String(skillName || '').trim();
  if (!cleanName) {
    throw new Error('skillName is required.');
  }

  const idx = items.findIndex((i) => i.skillName.toLowerCase() === cleanName.toLowerCase());

  if (action === 'remove') {
    const filtered = items.filter((i) => i.skillName.toLowerCase() !== cleanName.toLowerCase());
    store[key] = filtered;
    await persist();
    return { resumeId: key, items: filtered, summary: summarize(filtered) };
  }

  const validStatus = LEARNING_STATUSES.includes(status) ? status : 'Not Started';
  const now = new Date().toISOString();

  if (idx >= 0) {
    items[idx] = {
      ...items[idx],
      status: validStatus,
      category: category || items[idx].category,
      targetRole: targetRole || items[idx].targetRole,
      estimatedDuration: estimatedDuration || items[idx].estimatedDuration,
      updatedAt: now,
    };
  } else {
    items.push({
      skillName: cleanName,
      status: validStatus,
      category: category || 'Recommended',
      targetRole: targetRole || '',
      estimatedDuration: estimatedDuration || '',
      addedAt: now,
      updatedAt: now,
    });
  }

  store[key] = items;
  await persist();
  return { resumeId: key, items, summary: summarize(items) };
}
