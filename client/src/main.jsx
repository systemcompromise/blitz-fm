import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/auth.jsx';
import { FeedbackProvider } from './context/feedback.jsx';
import './index.css';

// Data router (satu rute "*") supaya editor bisa menahan perpindahan halaman saat isian belum disimpan.
const router = createBrowserRouter([{ path: '*', element: <App /> }]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FeedbackProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </FeedbackProvider>
  </StrictMode>,
);
