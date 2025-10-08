import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import AuthWrapper from './auth/AuthWrapper'
import AuthCallbackListener from './auth/AuthCallbackListener'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthWrapper>
      <AuthCallbackListener />
      <App />
    </AuthWrapper>
  </StrictMode>
)
