import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { App } from './app/app.tsx';

const sheet = document.head.appendChild(document.createElement('link'));
sheet.rel = 'stylesheet';
sheet.href = '/proto.css';

const root = createRoot(document.body);
flushSync(() => root.render(<App />));
