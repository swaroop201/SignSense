import os, glob, json, math, random
import numpy as np
import cv2
from tqdm import tqdm

# --------- EDIT THESE TWO PATHS ----------
DATASET_ROOT = r"C:\Users\divya\Downloads\asl_dataset"  # A..Z and 0..9 folders
OUT_DIR      = r"C:\Users\divya\OneDrive\Desktop\SignSense_final\sign-sense-web\public"

TARGETS = list("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")
MAX_PER_CLASS = None  # for a faster first run, set e.g. 300

import mediapipe as mp
mp_hands = mp.solutions.hands

def normalize_landmarks(landmarks_21):
    wx, wy = landmarks_21[0].x, landmarks_21[0].y
    dx = landmarks_21[9].x - wx
    dy = landmarks_21[9].y - wy
    scale = math.hypot(dx, dy) or 1.0
    feat = np.zeros(63, dtype=np.float32)
    for i, lm in enumerate(landmarks_21):
        feat[i*3+0] = (lm.x - wx) / scale
        feat[i*3+1] = (lm.y - wy) / scale
        feat[i*3+2] = lm.z / scale
    return feat

def cosine(a, b):
    a = a.astype(np.float32); b = b.astype(np.float32)
    dot = float((a*b).sum())
    na = float(np.sqrt((a*a).sum()) + 1e-8)
    nb = float(np.sqrt((b*b).sum()) + 1e-8)
    return dot/(na*nb)

# find class folders named exactly A..Z or 0..9 (case-insensitive)
def find_class_dirs(root):
    hits = {k: [] for k in TARGETS}
    for dirpath, dirnames, filenames in os.walk(root):
        base = os.path.basename(dirpath)
        if len(base) == 1:
            key = base.upper()
            if key in hits:
                hits[key].append(dirpath)
    return {k: v for k, v in hits.items() if v}

class_dirs = find_class_dirs(DATASET_ROOT)
labels = [c for c in TARGETS if c in class_dirs]
if not labels:
    raise SystemExit(f"No A–Z/0–9 class folders found under {DATASET_ROOT}")

print("Found classes:", labels)

features_by_class = {c: [] for c in labels}
hands = mp_hands.Hands(static_image_mode=True, max_num_hands=1, min_detection_confidence=0.5)

for c in labels:
    img_paths = []
    for d in class_dirs[c]:
        for ext in ("*.jpg","*.jpeg","*.png","*.webp","*.bmp"):
            img_paths.extend(glob.glob(os.path.join(d, ext)))
    if not img_paths:
        continue
    if MAX_PER_CLASS is not None and len(img_paths) > MAX_PER_CLASS:
        random.shuffle(img_paths)
        img_paths = img_paths[:MAX_PER_CLASS]

    kept = 0
    for p in tqdm(img_paths, desc=f"[{c}]"):
        img = cv2.imread(p)
        if img is None:
            continue
        rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        res = hands.process(rgb)
        if not res.multi_hand_landmarks:
            continue
        lm = res.multi_hand_landmarks[0].landmark
        feat = normalize_landmarks(lm)
        features_by_class[c].append(feat)
        kept += 1
    print(f"  kept {kept} / {len(img_paths)}")

hands.close()

labels = [c for c in labels if len(features_by_class[c]) > 0]
if not labels:
    raise SystemExit("No landmarks detected. Check dataset images.")

prototypes = []
for c in labels:
    X = np.stack(features_by_class[c], axis=0)
    proto = X.mean(axis=0).astype(np.float32)
    prototypes.append(proto)
prototypes = np.stack(prototypes, axis=0)

print("Prototypes shape:", prototypes.shape)
print("Labels:", labels)

# thresholds
sims_true, margins = [], []
for i, c in enumerate(labels):
    proto_c = prototypes[i]
    others = [prototypes[j] for j in range(len(labels)) if j != i]
    for feat in features_by_class[c]:
        s1 = cosine(feat, proto_c)
        s2 = max([cosine(feat, p) for p in others]) if others else 0.0
        sims_true.append(s1)
        margins.append(s1 - s2)

if sims_true:
    sim_thr = float(np.percentile(sims_true, 10))
    margin_thr = float(np.percentile(margins, 10))
else:
    sim_thr, margin_thr = 0.80, 0.15

print(f"Suggested thresholds → sim: {sim_thr:.2f}, margin: {margin_thr:.2f}")

os.makedirs(OUT_DIR, exist_ok=True)
json.dump(labels, open(os.path.join(OUT_DIR, "labels.json"), "w"))
json.dump(prototypes.tolist(), open(os.path.join(OUT_DIR, "prototypes.json"), "w"))
json.dump({"sim": round(sim_thr,2), "margin": round(margin_thr,2), "vote": 9},
          open(os.path.join(OUT_DIR, "thresholds.json"), "w"))

print("Wrote files to:", OUT_DIR)
