// ============================================================
// utils/roadmapStore.js — Persistent JSON store for Career Roadmaps
// ============================================================
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const ROADMAPS_FILE = path.join(DATA_DIR, 'roadmaps.json');

let cache = null;

async function ensureStoreLoaded() {
  if (cache) return cache;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(ROADMAPS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    cache = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    cache = {};
  }
  return cache;
}

async function persistStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(ROADMAPS_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

/**
 * Computes completion percentage and phase-wise progress from a roadmap object.
 */
export function computeRoadmapProgress(roadmap) {
  const phases = Array.isArray(roadmap?.phases) ? roadmap.phases : [];
  let totalTasks = 0;
  let completedTasks = 0;

  const phaseProgress = phases.map((phase) => {
    const tasks = Array.isArray(phase.tasks) ? phase.tasks : [];
    const total = tasks.length;
    const completed = tasks.filter((t) => Boolean(t.completed)).length;
    totalTasks += total;
    completedTasks += completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      phaseId: phase.id,
      phaseNumber: phase.phaseNumber,
      title: phase.title,
      totalTasks: total,
      completedTasks: completed,
      percentage,
    };
  });

  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    totalTasks,
    completedTasks,
    completionPercentage,
    phaseProgress,
  };
}

/**
 * Saves a newly generated roadmap to persistent storage.
 */
export async function saveRoadmap(roadmap) {
  const store = await ensureStoreLoaded();
  const progress = computeRoadmapProgress(roadmap);
  const record = {
    ...roadmap,
    progress,
    createdAt: roadmap.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store[record.roadmapId] = record;
  await persistStore();
  return record;
}

/**
 * Retrieves a roadmap by its roadmapId.
 */
export async function getRoadmapById(roadmapId) {
  if (!roadmapId) return null;
  const store = await ensureStoreLoaded();
  return store[roadmapId] || null;
}

/**
 * Retrieves the most recent roadmap associated with a resumeId.
 */
export async function getLatestRoadmapByResumeId(resumeId) {
  if (!resumeId) return null;
  const store = await ensureStoreLoaded();
  const matching = Object.values(store)
    .filter((r) => r.resumeId === resumeId)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
  return matching[0] || null;
}

/**
 * Updates task completion state(s) for a persisted roadmap.
 */
export async function updateRoadmapTaskProgress(roadmapId, { taskId, completed, taskUpdates }) {
  const store = await ensureStoreLoaded();
  const roadmap = store[roadmapId];
  if (!roadmap) return null;

  const updatesMap = new Map();
  if (taskId !== undefined) {
    updatesMap.set(taskId, Boolean(completed));
  }
  if (Array.isArray(taskUpdates)) {
    for (const item of taskUpdates) {
      if (item && item.taskId) {
        updatesMap.set(item.taskId, Boolean(item.completed));
      }
    }
  }

  roadmap.phases = roadmap.phases.map((phase) => ({
    ...phase,
    tasks: (phase.tasks || []).map((task) =>
      updatesMap.has(task.id) ? { ...task, completed: updatesMap.get(task.id) } : task
    ),
  }));

  roadmap.progress = computeRoadmapProgress(roadmap);
  roadmap.updatedAt = new Date().toISOString();

  store[roadmapId] = roadmap;
  await persistStore();
  return roadmap;
}
