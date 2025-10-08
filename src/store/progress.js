// src/store/Progress.js

// Key helper for localStorage
const KEY = (email) => `progress:${email}`;

// Fallback set if labels.json isn't available yet
const FALLBACK = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');

// Cache labels once fetched
let _labels = null;
async function getLabels() {
  if (_labels) return _labels;
  try {
    const res = await fetch('/labels.json');
    if (!res.ok) throw new Error('labels.json missing');
    _labels = await res.json();
  } catch (_) {
    _labels = FALLBACK;
  }
  return _labels;
}

// Load or bootstrap user progress
export function loadProgress(email) {
  try {
    const raw = localStorage.getItem(KEY(email));
    if (raw) return JSON.parse(raw);
  } catch (_) {}

  const p = {
    email,
    current: FALLBACK[0],   // will be updated next time by advance()
    completed: [],
    total_attempts: 0,
    total_correct: 0,
    current_streak: 0,
  };
  localStorage.setItem(KEY(email), JSON.stringify(p));
  return p;
}

function save(p) {
  localStorage.setItem(KEY(p.email), JSON.stringify(p));
  return p;
}

// Record an attempt and whether it was correct
export function markAttempt(email, isCorrect) {
  const p = loadProgress(email);
  p.total_attempts += 1;
  if (isCorrect) p.total_correct += 1;
  return save(p);
}

// Move to next target letter; mark current as completed
export async function advance(email) {
  const labels = await getLabels();
  const p = loadProgress(email);

  if (!p.completed.includes(p.current)) {
    p.completed.push(p.current);
  }

  const idx = Math.max(0, labels.indexOf(p.current));
  p.current = labels[(idx + 1) % labels.length];

  return save(p);
}
