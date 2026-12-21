import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Eye, FileText, ShieldAlert, XCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DocumentPreviewModal } from '../../components/dialogs/DocumentPreviewModal';
import { ConfirmDialog, Modal } from '../../components/dialogs/Modal';
import { OrgDetailModal } from '../../components/dialogs/OrgDetailModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { Organisation, OrganisationStatus, VerificationDocument } from '../../types';
import {
  formatDateTime,
  getDocumentTypeLabel,
  getVerificationStatusLabel,
} from '../../utils/format';

export const AdminVerificationPage: React.FC = () => {
  const { state, currentUser, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<
    'PENDING_QUEUE' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'DRAFTS'
  >(
    (searchParams.get('tab') as
      | 'PENDING_QUEUE'
      | 'UNDER_REVIEW'
      | 'APPROVED'
      | 'REJECTED'
      | 'SUSPENDED') || 'PENDING_QUEUE',
  );

  const [inspectOrg, setInspectOrg] = useState<Organisation | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    doc: VerificationDocument;
    orgName: string;
  } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Organisation | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [approveTarget, setApproveTarget] = useState<Organisation | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    org: Organisation;
    nextStatus: OrganisationStatus;
  } | null>(null);
  const [statusNote, setStatusNote] = useState('');

  const pendingQueue = useMemo(
    () =>
      state.organisations
        .filter((o) => o.verificationStatus === 'PENDING' && o.submittedForReviewAt !== null)
        .sort(
          (a, b) =>
            new Date(b.submittedForReviewAt ?? 0).getTime() -
            new Date(a.submittedForReviewAt ?? 0).getTime(),
        ),
    [state.organisations],
  );
  const underReviewList = useMemo(
    () => state.organisations.filter((o) => o.verificationStatus === 'UNDER_REVIEW'),
    [state.organisations],
  );
  const drafts = useMemo(
    () =>
      state.organisations.filter(
        (o) => o.verificationStatus === 'PENDING' && o.submittedForReviewAt === null,
      ),
    [state.organisations],
  );
  const approvedList = useMemo(
    () => state.organisations.filter((o) => o.verificationStatus === 'APPROVED'),
    [state.organisations],
  );
  const rejectedList = useMemo(
    () => state.organisations.filter((o) => o.verificationStatus === 'REJECTED'),
    [state.organisations],
  );
  const suspendedList = useMemo(
    () => state.organisations.filter((o) => o.organisationStatus !== 'ACTIVE'),
    [state.organisations],
  );

  const currentList =
    tab === 'PENDING_QUEUE'
      ? pendingQueue
      : tab === 'UNDER_REVIEW'
        ? underReviewList
        : tab === 'APPROVED'
          ? approvedList
          : tab === 'REJECTED'
            ? rejectedList
            : tab === 'SUSPENDED'
              ? suspendedList
              : drafts;

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !rejectTarget) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.adminVerifyDecision(
        rejectTarget.organisationType,
        rejectTarget.id,
        'REJECTED',
        rejectReason,
      ),
    );
    if (ok) {
      setRejectTarget(null);
      setRejectReason('');
    }
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !statusTarget) return;
    const ownerUser = state.users.find((u) => u.organisationId === statusTarget.org.id);
    if (!ownerUser) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.adminUpdateUserStatus(
        ownerUser.id,
        statusTarget.nextStatus,
        statusNote,
      ),
    );
    if (ok) {
      setStatusTarget(null);
      setStatusNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr(
          'Organisation Verification & Status Management',
          'நிறுவன Verification & Status மேலாண்மை',
        )}
        description={tr(
          'Only applications submitted for review appear in the Pending Queue. Admin may review private documents, approve/reject, or suspend/reactivate organisations.',
          'ஆய்வுக்கு சமர்ப்பிக்கப்பட்ட விண்ணப்பங்கள் மட்டுமே Pending வரிசையில் தோன்றும். Admin தனிப்பட்ட ஆவணங்களைப் பரிசோதித்து, அங்கீகரிக்க/நிராகரிக்க அல்லது நிறுவனங்களை இடைநிறுத்த/மீண்டும் செயல்படுத்த முடியும்.',
        )}
      />

      <div className="flex flex-wrap gap-2">
        {[
          {
            key: 'PENDING_QUEUE',
            label: `${tr('Submitted Pending', 'சமர்ப்பிக்கப்பட்ட Pending')} (${pendingQueue.length})`,
          },
          {
            key: 'UNDER_REVIEW',
            label: `${tr('Under Review', 'ஆய்வில்')} (${underReviewList.length})`,
          },
          {
            key: 'APPROVED',
            label: `${tr('Approved / Verified', 'அங்கீகரிக்கப்பட்டவை')} (${approvedList.length})`,
          },
          {
            key: 'REJECTED',
            label: `${tr('Rejected', 'நிராகரிக்கப்பட்டவை')} (${rejectedList.length})`,
          },
          {
            key: 'SUSPENDED',
            label: `${tr('Suspended / Inactive', 'இடைநிறுத்தப்பட்டவை')} (${suspendedList.length})`,
          },
          {
            key: 'DRAFTS',
            label: `${tr('Unsubmitted Drafts', 'சமர்ப்பிக்கப்படாத வரைவுகள்')} (${drafts.length})`,
          },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as typeof tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === item.key
                ? 'bg-[#126B43] text-white'
                : 'border border-[#E5E9E6] bg-white text-[#46524E] hover:bg-[#F7F8F6]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'DRAFTS' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <strong>{tr('Submission Rule Enforced:', 'சமர்ப்பிப்பு விதி:')}</strong>{' '}
          {tr(
            'Organisations listed here registered an account but have not yet submitted supporting documents for review, so they remain excluded from the Admin Pending Queue.',
            'இங்கு பட்டியலிடப்பட்டுள்ள நிறுவனங்கள் கணக்குப் பதிவு செய்துள்ளன, ஆனால் ஆய்வுக்கு ஆதரவு ஆவணங்களை இன்னும் சமர்ப்பிக்கவில்லை; எனவே அவை Admin Pending வரிசையில் சேர்க்கப்படவில்லை.',
          )}
        </div>
      )}

      {currentList.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={tr('No organisations in this view', 'இந்தப் பிரிவில் நிறுவனங்கள் இல்லை')}
          description={tr(
            'Switch tabs above or register/submit a new application to verify.',
            'மேலே உள்ள தாவல்களை மாற்றவும் அல்லது சரிபார்க்க புதிய விண்ணப்பத்தைப் பதிவு செய்யவும்.',
          )}
        />
      ) : (
        <div className="space-y-4">
          {currentList.map((org) => {
            const docs = state.verificationDocuments.filter((d) => d.organisationId === org.id);
            const activeDocs = docs.filter((d) => d.reviewStatus !== 'SUPERSEDED');
            return (
              <div
                key={org.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-navy-900">{org.name}</h3>
                      <StatusBadge
                        status={org.verificationStatus}
                        label={getVerificationStatusLabel(
                          org.verificationStatus,
                          org.isIndividualOrganizer,
                          language,
                        )}
                      />
                      <StatusBadge status={org.organisationStatus} />
                      <span className="rounded bg-[#F1F5F3] px-2 py-0.5 text-[11px] font-medium text-[#46524E]">
                        {org.isIndividualOrganizer
                          ? tr('EVENT-BASED INDIVIDUAL', 'நிகழ்வு தனிநபர்')
                          : org.organisationType === 'NGO'
                            ? 'Trust / NGO'
                            : 'Provider'}
                      </span>
                    </div>
                    <p className="text-xs text-[#64716D]">
                      {org.isIndividualOrganizer
                        ? `${tr('Event', 'நிகழ்வு')}: ${org.eventName || '—'} (${org.eventDate || '—'})`
                        : `${tr('Reg', 'பதிவு எண்')}: ${org.registrationNumber}`}{' '}
                      • {tr('Contact', 'தொடர்பு')}: {org.contactPerson} ({org.contactEmail}) •{' '}
                      {tr('District', 'மாவட்டம்')}: {org.city}
                    </p>
                    <p className="text-xs text-[#64716D]">
                      {tr('Submitted for Review:', 'ஆய்வுக்கு சமர்ப்பித்த நேரம்:')}{' '}
                      <strong>{formatDateTime(org.submittedForReviewAt)}</strong> •{' '}
                      {tr('Documents:', 'ஆவணங்கள்:')}{' '}
                      <strong>
                        {activeDocs.length} {tr('active', 'செயலில்')}
                      </strong>{' '}
                      ({docs.length} {tr('total incl. history', 'மொத்தம்')})
                    </p>
                    {org.rejectionReason && (
                      <p className="mt-1 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 border border-rose-200">
                        <strong>{tr('Rejection Reason:', 'நிராகரிப்பு காரணம்:')}</strong>{' '}
                        {org.rejectionReason}
                      </p>
                    )}
                    {org.statusNote && (
                      <p className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 border border-amber-200">
                        <strong>{tr('Status Note:', 'Status குறிப்பு:')}</strong> {org.statusNote}
                      </p>
                    )}

                    {/* Quick Doc Links */}
                    {docs.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {docs.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => setPreviewDoc({ doc: d, orgName: org.name })}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-2.5 py-1 text-xs font-medium text-navy-900 hover:bg-[#F1F5F3]"
                          >
                            <Eye className="h-3.5 w-3.5 text-forest-800" />
                            {getDocumentTypeLabel(d.documentType, language)}
                            <StatusBadge status={d.reviewStatus} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/admin/organisations/${org.id}`}
                      className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-xs font-semibold text-[#126B43] hover:bg-[#F7F8F6]"
                    >
                      {tr('Open Profile Page', 'Profile பக்கம் திற')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setInspectOrg(org)}
                      className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                    >
                      {tr('Full Details', 'முழு விவரம்')}
                    </button>

                    {(tab === 'PENDING_QUEUE' || tab === 'UNDER_REVIEW') && (
                      <>
                        {org.verificationStatus === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() =>
                              currentUser &&
                              void runAsyncAction(() =>
                                pagirvuApiService.adminVerifyDecision(
                                  org.organisationType,
                                  org.id,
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
                          onClick={() => setApproveTarget(org)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {org.isIndividualOrganizer
                            ? tr('Verify', 'சரிபார்')
                            : tr('Approve', 'அங்கீகரி')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget(org);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {tr('Reject', 'நிராகரி')}
                        </button>
                      </>
                    )}

                    {org.organisationStatus === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusTarget({ org, nextStatus: 'SUSPENDED' });
                          setStatusNote('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950 hover:bg-amber-100"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {tr('Suspend', 'இடைநிறுத்து')}
                      </button>
                    )}

                    {org.organisationStatus !== 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusTarget({ org, nextStatus: 'ACTIVE' });
                          setStatusNote('Reactivated after administrative review.');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                      >
                        {tr('Reactivate', 'மீண்டும் செயல்படுத்து')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inspect Modal (Admin CAN view docs) */}
      <OrgDetailModal
        organisation={inspectOrg}
        documents={
          inspectOrg
            ? state.verificationDocuments.filter((d) => d.organisationId === inspectOrg.id)
            : []
        }
        allowDocumentView
        onPreviewDocument={(doc) =>
          inspectOrg && setPreviewDoc({ doc, orgName: inspectOrg.name })
        }
        onClose={() => setInspectOrg(null)}
      />

      <DocumentPreviewModal
        document={previewDoc?.doc ?? null}
        organisationName={previewDoc?.orgName}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmDialog
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onConfirm={() => {
          if (currentUser && approveTarget) {
            void runAsyncAction(() =>
              pagirvuApiService.adminVerifyDecision(
                approveTarget.organisationType,
                approveTarget.id,
                'APPROVED',
                'Verified by Admin',
              ),
            );
          }
        }}
        title={tr('Approve Organisation?', 'நிறுவனத்தை அங்கீகரிக்கவா?')}
        message={tr(
          `Approve ${approveTarget?.name}? This enables full Food, Goods, and Money workflows for this organisation.`,
          `${approveTarget?.name} நிறுவனத்தை அங்கீகரிக்கவா? இது உணவு, பொருட்கள் மற்றும் நிதி செயல்பாடுகளை முழுமையாகத் திறக்கும்.`,
        )}
        confirmLabel={tr('Confirm Approval', 'அங்கீகாரத்தை உறுதிசெய்')}
        tone="primary"
      />

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={tr(
          `Reject Application – ${rejectTarget?.name}`,
          `விண்ணப்பத்தை நிராகரி – ${rejectTarget?.name}`,
        )}
        subtitle={tr(
          'Provide a clear reason so the organisation can fix details and resubmit.',
          'நிறுவனம் விவரங்களைச் சரிசெய்து மீண்டும் சமர்ப்பிக்க தெளிவான காரணத்தை அளிக்கவும்.',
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
              onClick={() => setRejectTarget(null)}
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
          `Update Organisation Status to ${statusTarget?.nextStatus}`,
          `நிறுவன Status-ஐ ${statusTarget?.nextStatus} ஆக மாற்று`,
        )}
        subtitle={`${statusTarget?.org.name} (${tr('preserves Verification Status:', 'Verification Status பாதுகாக்கப்படும்:')} ${statusTarget?.org.verificationStatus})`}
        maxWidth="md"
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <p className="text-xs text-[#64716D]">
            {statusTarget?.nextStatus === 'SUSPENDED'
              ? tr(
                  'Suspending invalidates active sessions immediately while keeping prior verification approval intact.',
                  'இடைநிறுத்துவது செயல்பாட்டில் உள்ள அமர்வுகளை உடனடியாக நிறுத்தும்; முந்தைய Verification ஒப்புதல் அப்படியே இருக்கும்.',
                )
              : tr(
                  'Reactivating restores operational access if verification is APPROVED.',
                  'Verification APPROVED ஆக இருந்தால் மீண்டும் செயல்படுத்துவது அணுகலைத் திரும்ப வழங்கும்.',
                )}
          </p>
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
