import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
)

// Auto-recover from chunk loading or deployment hash mismatches
window.addEventListener('vite:preloadError', (event) => {
  console.warn('Vite preload error detected (new deployment). Reloading page...', event);
  window.location.reload();
});

// Auto-recover from module script MIME errors caused by stale browser caches
window.addEventListener('error', (e) => {
  if (
    e.message &&
    (e.message.includes('Failed to load module script') ||
      e.message.includes('MIME type of "text/html"') ||
      e.message.includes('Loading chunk'))
  ) {
    console.warn('Stale chunk/MIME error detected. Purging caches and reloading...', e.message);
    const win = window as any;
    if (typeof win.caches !== 'undefined') {
      win.caches.keys().then((keys: string[]) => {
        Promise.all(keys.map((k: string) => win.caches.delete(k))).finally(() => {
          win.location.reload();
        });
      }).catch(() => {
        win.location.reload();
      });
    } else {
      win.location.reload();
    }
  }
});

// Register PWA Service Worker with auto-update
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        reg.update();
        console.log('Parish Portal Service Worker registered:', reg.scope);
      })
      .catch((err) => {
        console.warn('Service Worker registration failed:', err);
      });
  });
}


