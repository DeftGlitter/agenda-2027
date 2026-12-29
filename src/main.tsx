import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { setupApp } from './lib/install'
import { StoreProvider } from './store'
import { SyncProvider } from './sync'

setupApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider><SyncProvider><App /></SyncProvider></StoreProvider>
  </StrictMode>,
)
