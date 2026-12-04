import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
    try {
      localStorage.removeItem('pagirvu_prototype_state_v1');
    } catch {
      // Ignore storage access failures
    }
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-7 shadow-sm">
            <div className="flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
              <h1 className="text-base font-bold">Pagirvu Prototype Encountered an Error</h1>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              A client-side rendering issue occurred. Resetting the simulated demo state usually
              resolves corrupted browser storage or stale prototype data.
            </p>
            <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-slate-100 p-3 text-xs text-rose-800">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data &amp; Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
