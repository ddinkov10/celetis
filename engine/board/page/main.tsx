import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { App } from './app/app.tsx';
import { PrototypePicker } from './prototype-picker.tsx';

const root = createRoot(document.body);
flushSync(() =>
  root.render(
    <>
      <App />
      {process.env.NODE_ENV !== 'production' && <PrototypePicker />}
    </>,
  ),
);
