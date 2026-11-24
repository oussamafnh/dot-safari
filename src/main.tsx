import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/antonio/400.css';
import '@fontsource/antonio/700.css';
import '@fontsource-variable/manrope';
import './styles/main.css';
import App from './App';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
