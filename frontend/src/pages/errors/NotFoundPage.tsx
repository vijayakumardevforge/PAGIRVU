import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#F7F8F6] px-4 text-center">
    <span className="rounded-full bg-[#FFF0D2] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#94600A] border border-[#F6DFB0]">
      404 • Route Not Found
    </span>
    <h1 className="mt-3 text-[26px] font-bold text-[#182329]">Page Not Found</h1>
    <p className="mt-2 max-w-md text-[14px] text-[#64716D]">
      The requested Pagirvu prototype route could not be found. Return to the landing page or demo login screen.
    </p>
    <div className="mt-6 flex gap-3">
      <Link to="/" className="pg-btn-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>
      <Link to="/login" className="pg-btn-secondary">
        Demo Login
      </Link>
    </div>
  </div>
);
