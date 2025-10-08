// src/lib/asl.js

// Normalize 21 hand landmarks (x,y,z in [0..1]) into a 63-length feature:
// - translate so wrist (index 0) is at origin
// - scale by distance from wrist to landmark 9 (middle-finger MCP-ish)
// - flatten to [x1,y1,z1, x2,y2,z2, ...]
export function normalizeLandmarks(pts) {
  // pts: [{x,y,z}, ...] length 21
  if (!pts || pts.length < 21) return new Float32Array(63);

  const x0 = pts[0].x || 0;
  const y0 = pts[0].y || 0;

  const dx9 = (pts[9].x || 0) - x0;
  const dy9 = (pts[9].y || 0) - y0;
  const scale = Math.hypot(dx9, dy9) || 1.0;

  const out = new Float32Array(63);
  for (let i = 0; i < 21; i++) {
    const x = (pts[i].x || 0) - x0;
    const y = (pts[i].y || 0) - y0;
    const z = (pts[i].z || 0);
    const j = i * 3;
    out[j + 0] = x / scale;
    out[j + 1] = y / scale;
    out[j + 2] = z / scale;
  }
  return out;
}

// Cosine similarity between two equal-length numeric arrays
export function cosine(a, b) {
  const n = Math.min(a.length || 0, b.length || 0);
  if (!n) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < n; i++) {
    const ai = a[i] || 0;
    const bi = b[i] || 0;
    dot += ai * bi;
    na += ai * ai;
    nb += bi * bi;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb) || 1e-8;
  return dot / denom;
}

// Push a token into a fixed-size buffer and return a "stable" token
// when we see K identical, consecutive tokens (and not 'Unknown')
export function votePush(buf, token, K = 9) {
  if (!Array.isArray(buf)) return 'Unknown';
  buf.push(token);
  if (buf.length > K) buf.shift();

  if (buf.length < K) return 'Unknown';
  const first = buf[0];
  if (first === 'Unknown') return 'Unknown';

  for (let i = 1; i < buf.length; i++) {
    if (buf[i] !== first) return 'Unknown';
  }
  return first; // stable!
}
