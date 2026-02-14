import { useEffect } from 'react';
import React from 'react';
import ReactDOM from 'react-dom/client';
import toast, { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

function ApiErrorToaster() {
  useEffect(() => {
    const onError = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail;
      if (msg && typeof msg === 'string') toast.error(msg);
    };
    window.addEventListener('api:error', onError);
    return () => window.removeEventListener('api:error', onError);
  }, []);
  return null;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ApiErrorToaster />
    <Toaster position="top-center" toastOptions={{ duration: 4000 }} />
    <App />
  </React.StrictMode>
);
