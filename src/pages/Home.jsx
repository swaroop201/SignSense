import React, { useEffect, useState } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import { loadProgress } from '../store/Progress'
import { Link, useNavigate } from 'react-router-dom'

export default function Home() {
  const { isAuthenticated, user, loginWithRedirect } = useAuth0()
  const [p, setP] = useState(null)
  const nav = useNavigate()

  useEffect(() => {
    if (isAuthenticated && user?.email) setP(loadProgress(user.email))
  }, [isAuthenticated, user?.email])

  const completed = p?.completed?.length || 0
  const pct = Math.round((completed / 36) * 100)

  return (
    <div className="grid">
      <div className="card">
        <h1 style={{fontWeight:900, fontSize:28}}>Sign<span style={{color:'#58CC02'}}>Sense</span></h1>
        <p>Master ASL alphabet & digits with your camera.</p>
        {!isAuthenticated ? (
          <button className="btn" onClick={() => loginWithRedirect()}>Login / Sign up</button>
        ) : (
          <button className="btn" onClick={() => nav('/learn')}>Continue Learning</button>
        )}
      </div>

      {isAuthenticated && p && (
        <div className="card">
          <div style={{display:'flex', justifyContent:'space-between', fontWeight:700}}>
            <span>{completed} / 36 mastered</span>
            <span style={{color:'#58CC02'}}>{pct}%</span>
          </div>
          <div style={{height:10, background:'#1f2937', borderRadius:12, marginTop:8}}>
            <div style={{height:'100%', width:`${pct}%`, background:'#58CC02', borderRadius:12}}/>
          </div>
          <div style={{display:'grid', gridTemplateColumns:'repeat(7, 1fr)', gap:6, marginTop:12}}>
            {'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('').map(ch => {
              const done = p.completed.includes(ch)
              const cur = p.current===ch
              const cls = done ? {background:'#10b981', color:'#fff'} :
                          cur ? {background:'#3b82f6', color:'#fff'} :
                                {background:'#111827', color:'#9ca3af', border:'1px solid #374151'}
              return <div key={ch} style={{...cls, borderRadius:10, aspectRatio:'1/1', display:'grid', placeItems:'center', fontWeight:800}}>{ch}</div>
            })}
          </div>
        </div>
      )}

      <div className="card">
        <p>Tip: Use good lighting and keep your hand centered for best results.</p>
        <Link to="/progress" className="btn secondary" style={{display:'inline-block', marginTop:8}}>View Progress</Link>
      </div>
    </div>
  )
}
