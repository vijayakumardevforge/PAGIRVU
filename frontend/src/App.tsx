import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/ToastContainer';
import { DemoAppProvider } from './context/DemoAppContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './context/ToastProvider';
import { AppRouter } from './routes/AppRouter';

export function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <BrowserRouter useTransitions={false}>
          <ToastProvider>
            <DemoAppProvider>
              <AppRouter />
              <ToastContainer />
            </DemoAppProvider>
          </ToastProvider>
        </BrowserRouter>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

export default App;
