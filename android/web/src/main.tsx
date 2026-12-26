import { createRoot } from 'react-dom/client';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import './style.css';
import { App } from './app';
import { boot } from './state';
boot();
createRoot(document.getElementById('root')!).render(<App />);
