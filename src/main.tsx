import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { DojangStoreProvider } from './store/useDojangStore';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DojangStoreProvider>
      <App />
    </DojangStoreProvider>
  </React.StrictMode>
);

// Register offline PWA Service Worker cleanly in production builds only (never blocks Vite HMR)
if (
  import.meta.env.PROD &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Gracefully ignore in restricted/incognito contexts
    });
  });
}
