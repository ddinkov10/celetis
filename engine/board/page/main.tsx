import './prototype/demo.ts';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { App } from './app/app.tsx';
import { Picker } from './prototype/picker.tsx';

const root = createRoot(document.body);
flushSync(() => root.render(<><App /><Picker /></>));
