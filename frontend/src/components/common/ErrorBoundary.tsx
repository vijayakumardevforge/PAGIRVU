import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { trText } from '../../context/LanguageContext';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : String(error),
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('Pagirvu UI runtime error:', error, info);
  }

  handleReset = () => {
    window.location.href = '/';
  };

  handleClearSessionAndReset = () => {
    try {
      localStorage.removeItem('pagirvu_auth_session_v1');
    } catch {
      // Ignore storage access failures
    }
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] p-6">
          <div className="w-full max-w-lg rounded-[10px] border border-[#F4C8C4] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="flex items-center gap-2 text-[#B83D35]">
              <AlertTriangle className="h-5 w-5" />
              <h1 className="text-base font-bold">
                {trText('Pagirvu Encountered an Error', 'Pagirvu-ல் பிழை ஏற்பட்டது')}
              </h1>
            </div>
            <p className="mt-2 text-xs text-[#64716D]">
              {trText(
                'A client-side rendering issue occurred. Reloading the page usually resolves temporary browser state issues.',
                'பக்கத்தை ஏற்றுவதில் தற்காலிகப் பிழை ஏற்பட்டது. பக்கத்தை மீண்டும் ஏற்றினால் இது சரியாகிவிடும்.',
              )}
            </p>
            <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-[#F1F5F3] p-3 text-xs text-[#B83D35]">
              {this.state.message}
            </pre>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="pg-btn-primary text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {trText('Reload Application', 'பக்கத்தை மீண்டும் ஏற்றவும்')}
              </button>
              <button
                type="button"
                onClick={this.handleClearSessionAndReset}
                className="pg-btn-secondary text-xs"
              >
                {trText('Clear Session & Reload', 'Session-ஐ அழித்து ஏற்றவும்')}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
