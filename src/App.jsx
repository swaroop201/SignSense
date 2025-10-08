// src/App.jsx
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { useAuth0 } from '@auth0/auth0-react'
import Home from './pages/Home.jsx'
import Learn from './pages/Learn.jsx'
import Progress from './pages/progress.jsx'
import Profile from './pages/Profile.jsx'


function Protected({ children }) {
  const { isAuthenticated, isLoading, loginWithRedirect } = useAuth0()
  if (isLoading) return <div style={{padding:24}}>Loading…</div>
  if (!isAuthenticated) { loginWithRedirect(); return null }
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <header style={{display:'flex',gap:16, padding:16, borderBottom:'1px solid #eee'}}>
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/Learn">Learn</NavLink>
        <NavLink to="/Progress">Progress</NavLink>
        <NavLink to="/Profile">Profile</NavLink>
      
      </header>

      <Routes>
        <Route path="/" element={<Protected><Home/></Protected>} />
        <Route path="/Learn" element={<Protected><Learn/></Protected>} />
        <Route path="/Progress" element={<Protected><Progress/></Protected>} />
        <Route path="/Profile" element={<Protected><Profile/></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
