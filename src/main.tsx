import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './phone/App';
import './fonts/fonts.css';
import './theme.css';
import './phone/phone.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
