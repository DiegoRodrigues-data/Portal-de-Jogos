import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './App';
import { applyTextSize } from './components/TextSize';
import { queryClient } from './lib/queries';
import { useSession } from './lib/session';
import { flush } from './lib/telemetry';
import './styles.css';

void useSession.getState().bootstrap();
void flush();

applyTextSize();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
