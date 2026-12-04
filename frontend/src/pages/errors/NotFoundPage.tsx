import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
    <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">404</p>
    <h1 className="mt-2 text-2xl font-bold text-navy-900">Page Not Found</h1>
    <p className="mt-2 max-w-md text-sm text-slate-600">
      The requested Pagirvu prototype route could not be found. Return to the landing page or
      login screen.
    </p>
    <div className="mt-6 flex gap-3">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>
      <Link
        to="/login"
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50"
      >
        Demo Login
      </Link>
    </div>
  </div>
);
