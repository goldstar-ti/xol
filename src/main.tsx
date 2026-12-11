// file: src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/nobbie/tokens.css';
import './styles/nobbie/bundle.css';
import './app.css';
import App from './App';

document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
document.body.dataset.shell = 'noggin';
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
