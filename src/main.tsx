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
