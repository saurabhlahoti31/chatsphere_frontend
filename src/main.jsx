import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Suppress harmless and external console warnings/errors (e.g. from Google SDK & Chrome Extensions)
const originalWarn = console.warn;
console.warn = (...args) => {
  const msg = args.join(' ');
  if (
    msg.includes('google.accounts.id.initialize() is called multiple times') ||
    msg.includes('Cross-Origin-Opener-Policy') ||
    msg.includes('The given origin is not allowed')
  ) {
    return;
  }
  originalWarn(...args);
};

const originalError = console.error;
console.error = (...args) => {
  const msg = args.join(' ');
  if (
    msg.includes('A listener indicated an asynchronous response') ||
    msg.includes('Cross-Origin-Opener-Policy') ||
    msg.includes('The given origin is not allowed')
  ) {
    return;
  }
  originalError(...args);
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

