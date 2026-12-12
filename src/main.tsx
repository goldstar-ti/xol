// file: src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';
import Gallery from './ui/Gallery';

document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
document.body.dataset.shell = 'noggin';
createRoot(document.getElementById('root')!).render(<StrictMode>{location.search === '?gallery' ? <Gallery /> : <App />}</StrictMode>);
