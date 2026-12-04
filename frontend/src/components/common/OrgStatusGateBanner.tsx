import React from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDemoApp } from '../../context/DemoAppContext';

export const OrgStatusGateBanner: React.FC = () => {
  const { currentOrganisation } = useDemoApp();
  if (!currentOrganisation) return null;

  const { verificationStatus, organisationStatus, submittedForReviewAt, rejectionReason, statusNote, organisationType } =
    currentOrganisation;
  const profilePath = organisationType === 'PROVIDER' ? '/provider/profile' : '/ngo/profile';

  if (organisationStatus === 'SUSPENDED') {
    return (
      <div className="mb-6 rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-950">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold">Organisation Account Suspended</h3>
            <p className="mt-1 text-xs leading-relaxed">
              Your organisation status is currently <strong>SUSPENDED</strong> (previous verification:{' '}
              <strong>{verificationStatus}</strong>). All donation and normal operational actions are
              blocked until an Admin reactivates the organisation.
              {statusNote && (
                <span className="mt-1 block font-medium">Reason: {statusNote}</span>
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (verificationStatus === 'REJECTED') {
    return (
      <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-950">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
            <div>
              <h3 className="text-sm font-semibold">Verification Application Rejected</h3>
              <p className="mt-1 text-xs leading-relaxed">
                {rejectionReason || 'Your application requires updates before approval.'}
              </p>
            </div>
          </div>
          <Link
            to={profilePath}
            className="shrink-0 rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-800"
          >
            Correct Details &amp; Resubmit
          </Link>
        </div>
      </div>
    );
  }

  if (verificationStatus === 'PENDING') {
    return (
      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h3 className="text-sm font-semibold">
                {submittedForReviewAt
                  ? 'Verification Pending Admin Review'
                  : 'Application Draft — Not Yet Submitted for Review'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed">
                {submittedForReviewAt
                  ? 'Your application and documents are in the Admin verification queue. Donation features unlock once Approved.'
                  : 'Upload at least one relevant supporting verification document and click "Submit for Review" in your Organisation Profile so Admin can review your application.'}
              </p>
            </div>
          </div>
          <Link
            to={profilePath}
            className="shrink-0 rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-amber-800"
          >
            {submittedForReviewAt ? 'View Profile & Docs' : 'Upload Docs & Submit'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
        <span>
          <strong>Verified &amp; Active Organisation:</strong> Eligible for all Food, Goods, and Direct Money workflows.
        </span>
      </div>
    </div>
  );
};
