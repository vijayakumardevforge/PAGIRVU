import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { OrganisationFullProfileSections } from '../../components/common/OrganisationFullProfileSections';
import { PageHeader } from '../../components/common/PageHeader';
import { DocumentPreviewModal } from '../../components/dialogs/DocumentPreviewModal';
import { ConfirmDialog, Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { OrganisationStatus, VerificationDocument } from '../../types';

export const AdminOrganisationProfilePage: React.FC = () => {
  const { orgId } = useParams<{ orgId: string }>();
  const { state, currentUser, runAsyncAction } = useDemoApp();
  const { tr } = useLanguage();

  const [previewDoc, setPreviewDoc] = useState<VerificationDocument | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [statusTarget, setStatusTarget] = useState<OrganisationStatus | null>(null);
  const [statusNote, setStatusNote] = useState('');

  const organisation = useMemo(
    () => state.organisations.find((o) => o.id === orgId) ?? null,
    [state.organisations, orgId],
  );

  const documents = useMemo(
    () =>
      organisation
        ? state.verificationDocuments.filter((d) => d.organisationId === organisation.id)
        : [],
    [organisation, state.verificationDocuments],
  );

  const ownerUser = useMemo(
    () =>
      organisation
        ? state.users.find(
            (u) => u.organisationId === organisation.id || u.id === organisation.ownerUserId,
          ) ?? null
        : null,
    [organisation, state.users],
  );

  if (!organisation) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={Building2}
          title={tr('Organisation Profile Not Found', 'நிறுவன Profile கிடைக்கவில்லை')}
          description={tr(
            'The requested organisation or trust could not be found in the current directory.',
            'தேடிய நிறுவனம் அல்லது Trust தற்போதைய பட்டியலில் கிடைக்கவில்லை.',
          )}
        />
        <Link
          to="/admin/organisations"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-xs font-semibold text-[#182329] hover:bg-[#F7F8F6]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {tr('Back to All Organisations', 'அனைத்து நிறுவனங்களுக்கும் திரும்பு')}
        </Link>
      </div>
    );
  }

  const directoryPath =
    organisation.organisationType === 'NGO' ? '/admin/ngos' : '/admin/providers';
  const directoryLabel =
    organisation.organisationType === 'NGO'
      ? tr('Registered NGOs', 'பதிவு செய்யப்பட்ட NGOs')
      : tr('Registered Providers', 'பதிவு செய்யப்பட்ட Providers');

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.adminVerifyDecision(
        organisation.organisationType,
        organisation.id,
        'REJECTED',
        rejectReason,
      ),
    );
    if (ok) {
      setRejectOpen(false);
      setRejectReason('');
    }
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !statusTarget || !ownerUser) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.adminUpdateUserStatus(ownerUser.id, statusTarget, statusNote),
    );
    if (ok) {
      setStatusTarget(null);
      setStatusNote('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            to={directoryPath}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 font-medium text-[#182329] hover:bg-[#F7F8F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {directoryLabel}
          </Link>
          <Link
            to="/admin/organisations"
            className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-1.5 font-medium text-[#46524E] hover:bg-[#EEF2EE]"
          >
            {tr('All Organisations', 'அனைத்து நிறுவனங்கள்')}
          </Link>
          <Link
            to="/admin/verification"
            className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-1.5 font-medium text-[#46524E] hover:bg-[#EEF2EE]"
          >
            {tr('Verification Queue', 'Verification வரிசை')}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(organisation.verificationStatus === 'PENDING' ||
            organisation.verificationStatus === 'UNDER_REVIEW') && (
            <>
              {organisation.verificationStatus === 'PENDING' && (
                <button
                  type="button"
                  onClick={() =>
                    currentUser &&
                    void runAsyncAction(() =>
                      pagirvuApiService.adminVerifyDecision(
                        organisation.organisationType,
                        organisation.id,
                        'UNDER_REVIEW',
                        '',
                      ),
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C8DFF5] bg-[#E3EFFB] px-3 py-2 text-xs font-semibold text-[#285D99] hover:bg-[#D4E6F9]"
                >
                  <Clock className="h-3.5 w-3.5" />
                  {tr('Mark Under Review', 'ஆய்வில் எனக் குறி')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setApproveOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {organisation.isIndividualOrganizer ? tr('Verify', 'சரிபார்') : tr('Approve', 'அங்கீகரி')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRejectReason('');
                  setRejectOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <XCircle className="h-3.5 w-3.5" />
                {tr('Reject', 'நிராகரி')}
              </button>
            </>
          )}

          {ownerUser && organisation.organisationStatus === 'ACTIVE' && (
              <button
                type="button"
                onClick={() => {
                  setStatusTarget('SUSPENDED');
                  setStatusNote('');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950 hover:bg-amber-100"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {tr('Suspend Account', 'கணக்கை இடைநிறுத்து')}
              </button>
            )}

          {ownerUser && organisation.organisationStatus !== 'ACTIVE' && (
            <button
              type="button"
              onClick={() => {
                setStatusTarget('ACTIVE');
                setStatusNote('Reactivated after administrative review.');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
            >
              {tr('Reactivate Account', 'கணக்கை மீண்டும் செயல்படுத்து')}
            </button>
          )}
        </div>
      </div>

      <PageHeader
        title={organisation.name}
        description={
          organisation.organisationType === 'NGO'
            ? tr(
                'Complete Trust / NGO profile, registration details, payment details, activity metrics, and private verification files.',
                'முழு Trust / NGO Profile, பதிவு விவரங்கள், கட்டண விவரங்கள், செயல்பாட்டு அளவீடுகள் மற்றும் தனிப்பட்ட Verification கோப்புகள்.',
              )
            : tr(
                'Complete Provider profile, registration details, payment details, activity metrics, and private verification files.',
                'முழு Provider Profile, பதிவு விவரங்கள், கட்டண விவரங்கள், செயல்பாட்டு அளவீடுகள் மற்றும் தனிப்பட்ட Verification கோப்புகள்.',
              )
        }
      />

      <OrganisationFullProfileSections
        organisation={organisation}
        documents={documents}
        allowDocumentView
        onPreviewDocument={setPreviewDoc}
      />

      <DocumentPreviewModal
        document={previewDoc}
        organisationName={organisation.name}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmDialog
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        onConfirm={() => {
          if (currentUser) {
            void runAsyncAction(() =>
              pagirvuApiService.adminVerifyDecision(
                organisation.organisationType,
                organisation.id,
                'APPROVED',
                'Verified by Admin',
              ),
            );
          }
        }}
        title={tr('Approve Organisation?', 'நிறுவனத்தை அங்கீகரிக்கவா?')}
        message={tr(
          `Approve ${organisation.name}? This unlocks full platform coordination for this organisation.`,
          `${organisation.name} நிறுவனத்தை அங்கீகரிக்கவா? இது தளத்தின் முழு செயல்பாடுகளையும் திறக்கும்.`,
        )}
        confirmLabel={tr('Confirm Approval', 'அங்கீகாரத்தை உறுதிசெய்')}
        tone="primary"
      />

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={tr(
          `Reject Application – ${organisation.name}`,
          `விண்ணப்பத்தை நிராகரி – ${organisation.name}`,
        )}
        subtitle={tr(
          'Provide a clear reason so the organisation can update details and resubmit.',
          'நிறுவனம் விவரங்களைப் புதுப்பித்து மீண்டும் சமர்ப்பிக்க தெளிவான காரணத்தை அளிக்கவும்.',
        )}
        maxWidth="md"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Rejection Reason *', 'நிராகரிப்பு காரணம் *')}
            </label>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder={tr(
                'Explain missing or invalid verification details...',
                'விடுபட்ட அல்லது தவறான Verification விவரங்களை விளக்கவும்...',
              )}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectOpen(false)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              {tr('Reject & Notify', 'நிராகரி & அறிவி')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={tr(
          `Update Organisation Status to ${statusTarget}`,
          `நிறுவன Status-ஐ ${statusTarget} ஆக மாற்று`,
        )}
        subtitle={`${organisation.name} (${tr('Verification Status remains', 'Verification Status அப்படியே இருக்கும்')} ${organisation.verificationStatus})`}
        maxWidth="md"
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Reason / Status Note *', 'காரணம் / Status குறிப்பு *')}
            </label>
            <textarea
              rows={3}
              required
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder={tr('Record administrative reason...', 'நிர்வாகக் காரணத்தைப் பதிவு செய்யவும்...')}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStatusTarget(null)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              {tr('Update Status', 'Status புதுப்பி')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
