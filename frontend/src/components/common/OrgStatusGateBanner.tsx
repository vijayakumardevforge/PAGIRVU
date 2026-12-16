import React from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDemoApp } from '../../context/DemoAppContext';

export const OrgStatusGateBanner: React.FC = () => {
  const { currentOrganisation } = useDemoApp();
  if (!currentOrganisation) return null;

  const {
    verificationStatus,
    organisationStatus,
    submittedForReviewAt,
    rejectionReason,
    statusNote,
    organisationType,
    isIndividualOrganizer,
  } = currentOrganisation;
  const profilePath = organisationType === 'PROVIDER' ? '/provider/profile' : '/ngo/profile';

  if (organisationStatus === 'SUSPENDED') {
    return (
      <div className="mb-6 rounded-[10px] border border-[#F4C8C4] bg-[#FCE5E3] p-4 text-[#8E2A23]">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B83D35]" />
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
      <div className="mb-6 rounded-[10px] border border-[#F4C8C4] bg-[#FCE5E3] p-4 text-[#8E2A23]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B83D35]" />
            <div>
              <h3 className="text-sm font-semibold">Verification Application Rejected</h3>
              <p className="mt-1 text-xs leading-relaxed">
                {rejectionReason || 'Your application requires updates before approval.'}
              </p>
            </div>
          </div>
          <Link
            to={profilePath}
            className="shrink-0 rounded-lg bg-[#B83D35] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#9C312A]"
          >
            Correct Details &amp; Resubmit
          </Link>
        </div>
      </div>
    );
  }

  if (verificationStatus === 'UNDER_REVIEW') {
    return (
      <div className="mb-6 rounded-[10px] border border-[#C8DFF5] bg-[#E3EFFB] p-4 text-[#1E4575]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#285D99]" />
            <div>
              <h3 className="text-sm font-semibold">
                {isIndividualOrganizer
                  ? 'Identity Documents Under Review'
                  : 'Verification Under Admin Review'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed">
                An authorised Admin is currently reviewing your submitted documents. Features unlock
                only after genuine verification approval.
              </p>
            </div>
          </div>
          <Link
            to={profilePath}
            className="shrink-0 rounded-lg bg-[#285D99] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E4575]"
          >
            View Status
          </Link>
        </div>
      </div>
    );
  }

  if (verificationStatus === 'PENDING') {
    return (
      <div className="mb-6 rounded-[10px] border border-[#F6DFB0] bg-[#FFF0D2] p-4 text-[#6F4604]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#94600A]" />
            <div>
              <h3 className="text-sm font-semibold">
                {submittedForReviewAt
                  ? isIndividualOrganizer
                    ? 'Pending Identity Verification'
                    : 'Verification Pending Admin Review'
                  : 'Application Draft — Not Yet Submitted for Review'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed">
                {submittedForReviewAt
                  ? isIndividualOrganizer
                    ? 'Registration submitted successfully. Your identity documents are pending verification.'
                    : 'Your application and documents are in the Admin verification queue. Donation features unlock once Approved.'
                  : 'Upload at least one relevant supporting verification document and click "Submit for Review" in your Profile so Admin can review your application.'}
              </p>
            </div>
          </div>
          <Link
            to={profilePath}
            className="shrink-0 rounded-lg bg-[#94600A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#7A4E07]"
          >
            {submittedForReviewAt ? 'View Profile & Docs' : 'Upload Docs & Submit'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6 flex items-center justify-between gap-2 rounded-[10px] border border-[#C6E6CC] bg-[#DFF2E3] px-4 py-2.5 text-xs text-[#176B3C]">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-[#176B3C]" />
        <span>
          <strong>Verified &amp; Active Organisation:</strong> Eligible for all Food, Goods, and Direct Money workflows.
        </span>
      </div>
    </div>
  );
};
