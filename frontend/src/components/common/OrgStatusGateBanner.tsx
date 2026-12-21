import React from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';

export const OrgStatusGateBanner: React.FC = () => {
  const { currentOrganisation } = useDemoApp();
  const { tr } = useLanguage();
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
            <h3 className="text-sm font-semibold">
              {tr('Organisation Account Suspended', 'நிறுவனக் கணக்கு தற்காலிகமாக நிறுத்தப்பட்டுள்ளது')}
            </h3>
            <p className="mt-1 text-xs leading-relaxed">
              {tr(
                `Your organisation status is currently SUSPENDED (previous verification: ${verificationStatus}). All donation and normal operational actions are blocked until an Admin reactivates the organisation.`,
                `உங்கள் நிறுவனத்தின் Status தற்போது SUSPENDED நிலையில் உள்ளது (முந்தைய Verification: ${verificationStatus}). Admin மீண்டும் செயல்படுத்தும் வரை அனைத்து நன்கொடை செயல்பாடுகளும் நிறுத்தப்பட்டுள்ளன.`,
              )}
              {statusNote && (
                <span className="mt-1 block font-medium">
                  {tr('Reason', 'காரணம்')}: {statusNote}
                </span>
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
              <h3 className="text-sm font-semibold">
                {tr('Verification Application Rejected', 'Verification விண்ணப்பம் நிராகரிக்கப்பட்டது')}
              </h3>
              <p className="mt-1 text-xs leading-relaxed">
                {rejectionReason ||
                  tr(
                    'Your application requires updates before approval.',
                    'ஒப்புதலுக்கு முன் உங்கள் விவரங்களைப் புதுப்பிக்க வேண்டும்.',
                  )}
              </p>
            </div>
          </div>
          <Link
            to={profilePath}
            className="shrink-0 rounded-lg bg-[#B83D35] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#9C312A]"
          >
            {tr('Correct Details & Resubmit', 'விவரங்களைத் திருத்தி மீண்டும் சமர்ப்பி')}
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
                  ? tr('Identity Documents Under Review', 'அடையாள ஆவணங்கள் ஆய்வில் உள்ளன')
                  : tr('Verification Under Admin Review', 'Admin ஆய்வில் உள்ளது')}
              </h3>
              <p className="mt-1 text-xs leading-relaxed">
                {tr(
                  'An authorised Admin is currently reviewing your submitted documents. Features unlock only after genuine verification approval.',
                  'அங்கீகரிக்கப்பட்ட Admin உங்கள் ஆவணங்களை இப்போது ஆய்வு செய்கிறார். Verification ஒப்புதலுக்குப் பிறகு அனைத்து வசதிகளும் திறக்கப்படும்.',
                )}
              </p>
            </div>
          </div>
          <Link
            to={profilePath}
            className="shrink-0 rounded-lg bg-[#285D99] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E4575]"
          >
            {tr('View Status', 'Status பார்க்க')}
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
                    ? tr('Pending Identity Verification', 'அடையாள Verification நிலுவையில் உள்ளது')
                    : tr('Verification Pending Admin Review', 'Admin Verification ஆய்விற்காக நிலுவையில் உள்ளது')
                  : tr(
                      'Application Draft — Not Yet Submitted for Review',
                      'வரைவு விண்ணப்பம் — இன்னும் ஆய்வுக்காக சமர்ப்பிக்கப்படவில்லை',
                    )}
              </h3>
              <p className="mt-1 text-xs leading-relaxed">
                {submittedForReviewAt
                  ? isIndividualOrganizer
                    ? tr(
                        'Registration submitted successfully. Your identity documents are pending verification.',
                        'பதிவு வெற்றிகரமாகச் சமர்ப்பிக்கப்பட்டது. உங்கள் அடையாள ஆவணங்கள் Verification நிலுவையில் உள்ளன.',
                      )
                    : tr(
                        'Your application and documents are in the Admin verification queue. Donation features unlock once Approved.',
                        'உங்கள் விண்ணப்பமும் ஆவணங்களும் Admin Verification வரிசையில் உள்ளன. ஒப்புதலுக்குப் பிறகு நன்கொடை வசதிகள் திறக்கப்படும்.',
                      )
                  : tr(
                      'Upload at least one relevant supporting verification document and click "Submit for Review" in your Profile so Admin can review your application.',
                      'குறைந்தது ஒரு ஆதார ஆவணத்தையாவது upload செய்து Profile-ல் "Submit for Review" என்பதை அழுத்தவும்.',
                    )}
              </p>
            </div>
          </div>
          <Link
            to={profilePath}
            className="shrink-0 rounded-lg bg-[#94600A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#7A4E07]"
          >
            {submittedForReviewAt
              ? tr('View Profile & Docs', 'Profile & ஆவணங்கள்')
              : tr('Upload Docs & Submit', 'ஆவணம் Upload & சமர்ப்பி')}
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
          <strong>{tr('Verified & Active Organisation:', 'Verified & Active நிறுவனம்:')}</strong>{' '}
          {tr(
            'Eligible for all Food, Goods, and Direct Money workflows.',
            'உணவு, பொருட்கள் மற்றும் நேரடி பண நன்கொடை செயல்பாடுகளுக்குத் தகுதியானது.',
          )}
        </span>
      </div>
    </div>
  );
};
