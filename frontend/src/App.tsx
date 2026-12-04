import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/ToastContainer';
import { DemoAppProvider } from './context/DemoAppContext';
import { ToastProvider } from './context/ToastProvider';
import { AppRouter } from './routes/AppRouter';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter useTransitions={false}>
        <ToastProvider>
          <DemoAppProvider>
            <AppRouter />
            <ToastContainer />
          </DemoAppProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
