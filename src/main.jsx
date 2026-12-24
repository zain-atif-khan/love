import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { TemporaryMute } from './components/TemporaryMute.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <TemporaryMute />
  </StrictMode>,
)
