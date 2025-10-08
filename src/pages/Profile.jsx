import React from 'react'
import { useAuth0 } from '@auth0/auth0-react'

export default function Profile() {
  const { isAuthenticated, user, loginWithRedirect, logout } = useAuth0()

  if (!isAuthenticated) {
    return (
      <div className="card">
        <p>Please log in to view your profile.</p>
        <button className="btn" onClick={() => loginWithRedirect()}>Login</button>
      </div>
    )
  }

  return (
    <div className="grid">
      <div className="card" style={{display:'flex', gap:12, alignItems:'center'}}>
        <div style={{width:64, height:64, borderRadius:'50%', background:'#3b82f6', display:'grid', placeItems:'center', fontWeight:900}}>
          {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
        </div>
        <div>
          <div style={{fontWeight:900, fontSize:20}}>{user?.name || 'User'}</div>
          <div style={{opacity:.7}}>{user?.email}</div>
        </div>
      </div>
      <div className="card">
        <p>SignSense teaches ASL through camera-based practice. Keep going—streaks matter!</p>
      </div>
      <button className="btn secondary" onClick={() => logout({ returnTo: window.location.origin })}>Sign out</button>
    </div>
  )
}
