import React, { useEffect, useRef, useState } from 'react'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { normalizeLandmarks, cosine, votePush } from '../lib/asl'

const DEFAULTS = { sim: 0.80, margin: 0.15, vote: 9 }

export default function CameraLesson({ target, onStable }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)

  const [ready, setReady] = useState(false)
  const [labels, setLabels] = useState([])
  const [protos, setProtos] = useState([])

  // Refs used inside RAF loop (avoid stale closures)
  const labelsRef = useRef([])
  const protosRef = useRef([])
  const thrRef = useRef(DEFAULTS)
  const landmarkerRef = useRef(null)
  const rafRef = useRef(0)
  const stoppedRef = useRef(false)
  const voteBuf = useRef([])

  // Reset voting buffer when target changes
  useEffect(() => {
    voteBuf.current = []
  }, [target])

  useEffect(() => {
    let stream

    const init = async () => {
      try {
        // 1) Load assets (labels, prototypes, thresholds)
        const [L, P, T] = await Promise.all([
          fetch('/labels.json').then(r => r.json()),
          fetch('/prototypes.json').then(r => r.json()),
          fetch('/thresholds.json')
            .then(r => (r.ok ? r.json() : DEFAULTS))
            .catch(() => DEFAULTS),
        ])
        setLabels(L); setProtos(P)
        labelsRef.current = L
        protosRef.current = P
        thrRef.current = { ...DEFAULTS, ...T }

        // 2) Init MediaPipe Hand Landmarker (WASM via CDN)
        const fileset = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        )
        landmarkerRef.current = await HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          },
          numHands: 1,
          runningMode: 'VIDEO',
        })

        // 3) Open camera
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false,
        })
        const v = videoRef.current
        if (!v) return
        v.srcObject = stream

        // Wait for video metadata so we get correct videoWidth/Height
        await new Promise((res) => {
          const onMeta = () => {
            v.removeEventListener('loadedmetadata', onMeta)
            res()
          }
          if (v.readyState >= 1) res()
          else v.addEventListener('loadedmetadata', onMeta)
        })

        await v.play()

        // 4) Prepare canvas
        const c = canvasRef.current
        const ctx = c.getContext('2d')
        c.width = v.videoWidth
        c.height = v.videoHeight

        setReady(true)
        stoppedRef.current = false

        // 5) RAF loop
        const loop = async () => {
          if (stoppedRef.current) return
          const lm = landmarkerRef.current
          if (!lm) return

          const now = performance.now()
          const res = await lm.detectForVideo(v, now)

          // Draw video frame
          ctx.drawImage(v, 0, 0, c.width, c.height)

          // Get landmarks array (handle possible API naming differences)
          const lms = res?.landmarks ?? res?.handLandmarks ?? []
          const L = labelsRef.current
          const P = protosRef.current
          const thr = thrRef.current

          if (lms.length && Array.isArray(P) && P.length > 0) {
            // Draw small squares on landmarks
            ctx.fillStyle = '#00ffff'
            for (const p of lms[0]) {
              ctx.fillRect(p.x * c.width - 2, p.y * c.height - 2, 4, 4)
            }

            // Build normalized feature vector
            const pts = lms[0].map(p => ({ x: p.x, y: p.y, z: p.z }))
            const feat = normalizeLandmarks(pts)

            // Cosine similarities vs prototypes
            const sims = P.map(proto => cosine(feat, proto))
            const k1 = sims.reduce((a, b, i) => (b > sims[a] ? i : a), 0)
            const s1 = sims[k1]
            const s2 = Math.max(...sims.filter((_, i) => i !== k1))
            const margin = s1 - s2
            const guess = L[k1]
            const accept = s1 >= thr.sim && margin >= thr.margin

            // Majority voting for stability
            const token = accept ? guess : 'Unknown'
            const stable = votePush(voteBuf.current, token, thr.vote)

            if (stable !== 'Unknown') {
              onStable?.({ guess: stable, sim: s1 })
              voteBuf.current = [] // reset after reporting a stable result
            }
          }

          rafRef.current = requestAnimationFrame(loop)
        }

        rafRef.current = requestAnimationFrame(loop)
      } catch (err) {
        console.error('CameraLesson init error:', err)
      }
    }

    init()

    // Cleanup on unmount or effect re-run
    return () => {
      stoppedRef.current = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (landmarkerRef.current?.close) {
        try { landmarkerRef.current.close() } catch {}
      }
      const tracks = videoRef.current?.srcObject?.getTracks?.() || []
      tracks.forEach(t => t.stop())
    }
  }, []) // ← init once

  return (
    <div className="card">
      <div style={{ marginBottom: 8, fontWeight: 800 }}>
        Show this sign: <span style={{ fontSize: 28 }}>{target}</span>
      </div>

      {/* We render the canvas; video is hidden (only used as a source) */}
      <video ref={videoRef} className="hidden" muted playsInline />
      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ aspectRatio: '16/9', borderRadius: 12, background: '#000' }}
      />

      {!ready && <p>Loading camera…</p>}
    </div>
  )
}
