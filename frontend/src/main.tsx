import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root')!;

window.addEventListener('error', (event) => {
  if (!rootEl.hasChildNodes()) {
    const box = document.createElement('div');
    box.style.cssText = 'padding:24px;font-family:sans-serif;color:#991b1b;';
    const heading = document.createElement('h2');
    heading.textContent = 'Pagirvu Startup Error';
    const pre = document.createElement('pre');
    pre.style.cssText = 'white-space:pre-wrap;background:#fef2f2;padding:12px;border-radius:8px;';
    pre.textContent = String(event.error || event.message || 'Unknown startup error');
    box.append(heading, pre);
    rootEl.appendChild(box);
  }
});

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
