// src/pages/Progress.jsx
import React, { useEffect, useState } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import { loadProgress } from '@/store/Progress'   // or '@/store/Progress'

export default function Progress() {
  const { isAuthenticated, user, loginWithRedirect } = useAuth0()
  const [p, setP] = useState(null)

  useEffect(() => {
    if (!isAuthenticated) return
    if (user?.email) setP(loadProgress(user.email))
  }, [isAuthenticated, user?.email])

  if (!isAuthenticated) {
    return (
      <div className="card">
        <p>Please log in to view progress.</p>
        <button className="btn" onClick={() => loginWithRedirect()}>Login</button>
      </div>
    )
  }

  if (!p) return <div className="card">Loading…</div>

  const acc = p.total_attempts ? Math.round((p.total_correct / p.total_attempts) * 100) : 0
  const done = p.completed.length

  return (
    <div className="grid">
      <div className="card">
        <h2 style={{fontWeight:900, fontSize:24}}>Your Progress</h2>
        <div className="grid" style={{gridTemplateColumns:'1fr 1fr', gap:12, marginTop:12}}>
          <div className="card"><div style={{opacity:.7}}>Completed</div><div style={{fontSize:24, fontWeight:900}}>{done} / 36</div></div>
          <div className="card"><div style={{opacity:.7}}>Accuracy</div><div style={{fontSize:24, fontWeight:900}}>{acc}%</div></div>
          <div className="card"><div style={{opacity:.7}}>Streak</div><div style={{fontSize:24, fontWeight:900}}>{p.current_streak}</div></div>
          <div className="card"><div style={{opacity:.7}}>Attempts</div><div style={{fontSize:24, fontWeight:900}}>{p.total_attempts}</div></div>
        </div>
      </div>

      <div className="card">
        <h3 style={{fontWeight:800}}>Alphabet & Digits</h3>
        <div style={{display:'grid', gridTemplateColumns:'repeat(7, 1fr)', gap:6, marginTop:12}}>
          {'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('').map(ch => {
            const isDone = p.completed.includes(ch)
            const isCur = p.current === ch
            const style = isDone ? {background:'#10b981', color:'#fff'} :
                          isCur ? {background:'#3b82f6', color:'#fff'} :
                                  {background:'#111827', color:'#9ca3af', border:'1px solid #374151'}
            return <div key={ch} style={{...style, borderRadius:10, aspectRatio:'1/1', display:'grid', placeItems:'center', fontWeight:800}}>{ch}</div>
          })}
        </div>
      </div>
    </div>
  )
}
