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
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { Organisation, OrganisationStatus, VerificationDocument } from '../../types';
import {
  DOCUMENT_TYPE_LABELS,
  formatDateTime,
  getVerificationStatusLabel,
} from '../../utils/format';

export const AdminVerificationPage: React.FC = () => {
  const { state, currentUser, runAsyncAction } = useDemoApp();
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
        title="Organisation Verification & Status Management"
        description="Only applications submitted for review appear in the Pending Queue. Admin may review private documents, approve/reject, or suspend/reactivate organisations."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'PENDING_QUEUE', label: `Submitted Pending (${pendingQueue.length})` },
          { key: 'UNDER_REVIEW', label: `Under Review (${underReviewList.length})` },
          { key: 'APPROVED', label: `Approved / Verified (${approvedList.length})` },
          { key: 'REJECTED', label: `Rejected (${rejectedList.length})` },
          { key: 'SUSPENDED', label: `Suspended / Inactive (${suspendedList.length})` },
          { key: 'DRAFTS', label: `Unsubmitted Drafts (${drafts.length})` },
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
          <strong>Submission Rule Enforced:</strong> Organisations listed here registered an account
          but have not yet called <code>POST /api/v1/organisations/me/submit-for-review</code> with
          supporting documents, so they remain excluded from the Admin Pending Queue.
        </div>
      )}

      {currentList.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No organisations in this view"
          description="Switch tabs above or register/submit a new application to verify."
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
                        )}
                      />
                      <StatusBadge status={org.organisationStatus} />
                      <span className="rounded bg-[#F1F5F3] px-2 py-0.5 text-[11px] font-medium text-[#46524E]">
                        {org.isIndividualOrganizer ? 'EVENT-BASED INDIVIDUAL' : org.organisationType}
                      </span>
                    </div>
                    <p className="text-xs text-[#64716D]">
                      {org.isIndividualOrganizer
                        ? `Event: ${org.eventName || '—'} (${org.eventDate || '—'})`
                        : `Reg: ${org.registrationNumber}`}{' '}
                      • Contact: {org.contactPerson} ({org.contactEmail}) • District: {org.city}
                    </p>
                    <p className="text-xs text-[#64716D]">
                      Submitted for Review:{' '}
                      <strong>{formatDateTime(org.submittedForReviewAt)}</strong> • Documents:{' '}
                      <strong>{activeDocs.length} active</strong> ({docs.length} total incl. history)
                    </p>
                    {org.rejectionReason && (
                      <p className="mt-1 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 border border-rose-200">
                        <strong>Rejection Reason:</strong> {org.rejectionReason}
                      </p>
                    )}
                    {org.statusNote && (
                      <p className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 border border-amber-200">
                        <strong>Status Note:</strong> {org.statusNote}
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
                            {DOCUMENT_TYPE_LABELS[d.documentType]}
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
                      Open Profile Page
                    </Link>
                    <button
                      type="button"
                      onClick={() => setInspectOrg(org)}
                      className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                    >
                      Full Details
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
                            Mark Under Review
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setApproveTarget(org)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {org.isIndividualOrganizer ? 'Verify' : 'Approve'}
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
                          Reject
                        </button>
                      </>
                    )}

                    {org.organisationStatus === 'ACTIVE' && org.verificationStatus === 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusTarget({ org, nextStatus: 'SUSPENDED' });
                          setStatusNote('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950 hover:bg-amber-100"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Suspend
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
                        Reactivate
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
        title="Approve Organisation?"
        message={`Approve ${approveTarget?.name}? This enables full Food, Goods, and Money workflows for this organisation.`}
        confirmLabel="Confirm Approval"
        tone="primary"
      />

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Application – ${rejectTarget?.name}`}
        subtitle="Provide a clear reason so the organisation can fix details and resubmit."
        maxWidth="md"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Rejection Reason *</label>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="Explain missing or invalid verification details..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Reject &amp; Notify
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={`Update Organisation Status to ${statusTarget?.nextStatus}`}
        subtitle={`${statusTarget?.org.name} (preserves verification_status: ${statusTarget?.org.verificationStatus})`}
        maxWidth="md"
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <p className="text-xs text-[#64716D]">
            {statusTarget?.nextStatus === 'SUSPENDED'
              ? 'Suspending invalidates active sessions immediately while keeping prior verification approval intact.'
              : 'Reactivating restores operational access if verification is APPROVED.'}
          </p>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Reason / Status Note *</label>
            <textarea
              rows={3}
              required
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="Record administrative reason..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStatusTarget(null)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Update Status
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
