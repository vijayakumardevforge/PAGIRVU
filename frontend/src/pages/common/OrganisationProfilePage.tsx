import React, { useState } from 'react';
import { Eye, FileUp, Lock, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DocumentPreviewModal } from '../../components/dialogs/DocumentPreviewModal';
import { ConfirmDialog } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { DocumentType, ProviderClassification, VerificationDocument } from '../../types';
import { DOCUMENT_TYPE_LABELS, formatDateTime, formatFileSize } from '../../utils/format';

export const OrganisationProfilePage: React.FC = () => {
  const { currentUser, currentOrganisation, state, runAction } = useDemoApp();
  const [previewDoc, setPreviewDoc] = useState<VerificationDocument | null>(null);
  const [confirmSensitiveSave, setConfirmSensitiveSave] = useState(false);

  const [name, setName] = useState(currentOrganisation?.name ?? '');
  const [registrationNumber, setRegistrationNumber] = useState(
    currentOrganisation?.registrationNumber ?? '',
  );
  const [address, setAddress] = useState(currentOrganisation?.address ?? '');
  const [city, setCity] = useState(currentOrganisation?.city ?? '');
  const [offersFood, setOffersFood] = useState(currentOrganisation?.offersFood ?? false);
  const [offersGoods, setOffersGoods] = useState(currentOrganisation?.offersGoods ?? false);
  const [providerClassification, setProviderClassification] = useState<
    ProviderClassification | ''
  >(currentOrganisation?.providerClassification ?? '');

  const [contactEmail, setContactEmail] = useState(currentOrganisation?.contactEmail ?? '');
  const [contactPhone, setContactPhone] = useState(currentOrganisation?.contactPhone ?? '');
  const [contactPerson, setContactPerson] = useState(currentOrganisation?.contactPerson ?? '');
  const [officialDonationInstructions, setOfficialDonationInstructions] = useState(
    currentOrganisation?.officialDonationInstructions ?? '',
  );

  const [docType, setDocType] = useState<DocumentType>(
    currentOrganisation?.organisationType === 'NGO' ? 'TRUST_NGO_REGISTRATION' : 'ORG_REGISTRATION',
  );
  const [customDocLabel, setCustomDocLabel] = useState('');
  const [replaceDocId, setReplaceDocId] = useState('');
  const [uploadError, setUploadError] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const isSuspendedOrInactive = currentOrganisation.organisationStatus !== 'ACTIVE';
  const orgDocs = state.verificationDocuments.filter(
    (d) => d.organisationId === currentOrganisation.id,
  );
  const activeDocs = orgDocs.filter(
    (d) => d.reviewStatus !== 'SUPERSEDED' && d.reviewStatus !== 'REJECTED',
  );

  const sensitiveChanged =
    currentOrganisation.name !== name.trim() ||
    currentOrganisation.registrationNumber !== registrationNumber.trim() ||
    currentOrganisation.address !== address.trim() ||
    currentOrganisation.offersFood !== offersFood ||
    currentOrganisation.offersGoods !== offersGoods ||
    (currentOrganisation.providerClassification ?? '') !== providerClassification;

  const performSave = () => {
    runAction((s) =>
      pagirvuMockService.updateOrganisationProfile(s, currentUser.id, currentOrganisation.id, {
        name,
        registrationNumber,
        address,
        city,
        offersFood,
        offersGoods,
        providerClassification:
          currentOrganisation.organisationType === 'PROVIDER'
            ? (providerClassification || null)
            : null,
        contactEmail,
        contactPhone,
        contactPerson,
        officialDonationInstructions,
      }),
    );
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentOrganisation.verificationStatus === 'APPROVED' && sensitiveChanged) {
      setConfirmSensitiveSave(true);
    } else {
      performSave();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed: ('application/pdf' | 'image/jpeg' | 'image/png')[] = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ];
    if (!allowed.includes(file.type as 'application/pdf' | 'image/jpeg' | 'image/png')) {
      setUploadError('Only PDF, JPG, or PNG files up to 5 MB are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Uploaded file exceeds 5 MB limit.');
      return;
    }
    runAction((s) =>
      pagirvuMockService.uploadVerificationDocument(s, currentUser.id, currentOrganisation.id, {
        documentType: docType,
        customDocumentLabel: docType === 'OTHER' ? customDocLabel : undefined,
        fileName: file.name,
        contentType: file.type as 'application/pdf' | 'image/jpeg' | 'image/png',
        fileSizeBytes: file.size,
        replaceDocId: replaceDocId || undefined,
      }),
    );
    setReplaceDocId('');
  };

  const handleUploadDemoFile = () => {
    setUploadError('');
    runAction((s) =>
      pagirvuMockService.uploadVerificationDocument(s, currentUser.id, currentOrganisation.id, {
        documentType: docType,
        customDocumentLabel: docType === 'OTHER' ? customDocLabel : undefined,
        fileName:
          docType === 'FSSAI_LICENSE'
            ? 'renewed_fssai_license_2027.pdf'
            : 'updated_supporting_document.pdf',
        contentType: 'application/pdf',
        fileSizeBytes: 915000,
        replaceDocId: replaceDocId || undefined,
      }),
    );
    setReplaceDocId('');
  };

  const handleSubmitForReview = () => {
    runAction((s) =>
      pagirvuMockService.submitOrganisationForReview(s, currentUser.id, currentOrganisation.id),
    );
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) return;
    const ok = runAction((s) => pagirvuMockService.changeDemoPassword(s, currentUser.id));
    if (ok) {
      setCurrentPassword('');
      setNewPassword('');
    }
  };

  const availableDocTypes: DocumentType[] =
    currentOrganisation.organisationType === 'NGO'
      ? ['TRUST_NGO_REGISTRATION', 'ORG_REGISTRATION', 'OTHER']
      : offersFood
        ? ['ORG_REGISTRATION', 'FSSAI_LICENSE', 'OTHER']
        : ['ORG_REGISTRATION', 'OTHER'];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organisation Profile & Verification"
        description="Ordinary contact updates retain APPROVED status; sensitive legal/address/capability or document changes trigger PENDING re-verification."
        badge={
          <div className="flex gap-1.5">
            <StatusBadge status={currentOrganisation.verificationStatus} />
            <StatusBadge status={currentOrganisation.organisationStatus} />
          </div>
        }
        actions={
          !isSuspendedOrInactive &&
          (currentOrganisation.verificationStatus === 'REJECTED' ||
            (currentOrganisation.verificationStatus === 'PENDING' &&
              !currentOrganisation.submittedForReviewAt)) ? (
            <button
              type="button"
              onClick={handleSubmitForReview}
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
            >
              <Send className="h-3.5 w-3.5" />
              {currentOrganisation.verificationStatus === 'REJECTED'
                ? 'Resubmit for Admin Review'
                : 'Submit for Admin Review'}
            </button>
          ) : undefined
        }
      />

      <OrgStatusGateBanner />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveSubmit}
          className="lg:col-span-7 space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-navy-900">Organisation Details</h2>
            <span className="text-xs text-slate-500">
              Submitted: {formatDateTime(currentOrganisation.submittedForReviewAt)}
            </span>
          </div>

          <fieldset disabled={isSuspendedOrInactive} className="space-y-4 disabled:opacity-60">
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
              <strong>Sensitive Fields (Trigger Admin Re-Verification if Approved):</strong> Legal
              Name, Registration Number, Address, Provider Capabilities / Classification.
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Legal Organisation Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Registration Number *
                </label>
                <input
                  type="text"
                  required
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">Address *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {currentOrganisation.organisationType === 'PROVIDER' && (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    Donation Capabilities
                  </label>
                  <div className="mt-2 flex flex-col gap-1.5 text-sm">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={offersFood}
                        onChange={(e) => setOffersFood(e.target.checked)}
                      />
                      Offers Food
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={offersGoods}
                        onChange={(e) => setOffersGoods(e.target.checked)}
                      />
                      Offers Goods
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    Provider Classification
                  </label>
                  <select
                    value={providerClassification}
                    onChange={(e) =>
                      setProviderClassification(e.target.value as ProviderClassification | '')
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Optional (Goods-only)</option>
                    <option value="REGULAR">REGULAR</option>
                    <option value="EVENT_BASED">EVENT_BASED</option>
                    <option value="BOTH">BOTH</option>
                  </select>
                </div>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-forest-800">
                Ordinary Contact Details (Retains Approved Status &amp; Audited)
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Contact Person *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Contact Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Contact Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            {currentOrganisation.organisationType === 'NGO' && (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Official Contact &amp; Direct Money Donation Instructions (Phase 4 Display)
                </label>
                <textarea
                  rows={3}
                  value={officialDonationInstructions}
                  onChange={(e) => setOfficialDonationInstructions(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Official Trust bank/UPI handle or office cheque contact details. Never store bank passwords or UPI PINs."
                />
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-slate-400" />
                Login Email (Read-only in Phase 1):{' '}
                <strong className="font-mono text-navy-900">{currentUser.email}</strong>
              </span>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
            >
              Save Profile Changes
            </button>
          </fieldset>
        </form>

        {/* Right Column: Documents + Password */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy-900">
                Verification Documents ({activeDocs.length} active)
              </h2>
              <ShieldCheck className="h-5 w-5 text-forest-800" />
            </div>

            {!isSuspendedOrInactive && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                    <FileUp className="h-4 w-4 text-forest-800" />
                    Upload / Replace Document (PDF/JPG/PNG ≤ 5 MB)
                  </span>
                  <button
                    type="button"
                    onClick={handleUploadDemoFile}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-navy-900 hover:bg-slate-100"
                  >
                    Upload Demo File
                  </button>
                </div>

                {uploadError && (
                  <p className="text-xs text-rose-700">{uploadError}</p>
                )}

                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocumentType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  {availableDocTypes.map((dt) => (
                    <option key={dt} value={dt}>
                      {DOCUMENT_TYPE_LABELS[dt]}
                    </option>
                  ))}
                </select>

                {docType === 'OTHER' && (
                  <input
                    type="text"
                    value={customDocLabel}
                    onChange={(e) => setCustomDocLabel(e.target.value)}
                    placeholder="Custom document description"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                )}

                {orgDocs.filter((d) => d.reviewStatus !== 'SUPERSEDED').length > 0 && (
                  <select
                    value={replaceDocId}
                    onChange={(e) => setReplaceDocId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  >
                    <option value="">Add as new additional document</option>
                    {orgDocs
                      .filter((d) => d.reviewStatus !== 'SUPERSEDED')
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          Replace "{d.originalFileName}" (marks old as SUPERSEDED)
                        </option>
                      ))}
                  </select>
                )}

                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={handleFileUpload}
                  className="block w-full text-xs text-slate-600 file:mr-2 file:rounded file:border file:border-slate-300 file:bg-white file:px-2.5 file:py-1 file:text-xs"
                />
              </div>
            )}

            <div className="space-y-2.5">
              {orgDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-lg border border-slate-200 p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-navy-900">{doc.originalFileName}</p>
                      <p className="text-slate-500">
                        {DOCUMENT_TYPE_LABELS[doc.documentType]} • {formatFileSize(doc.fileSizeBytes)}
                      </p>
                    </div>
                    <StatusBadge status={doc.reviewStatus} />
                  </div>
                  {doc.reviewNote && (
                    <p className="mt-1.5 text-[11px] text-slate-600">
                      Review Note: {doc.reviewNote}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(doc.submittedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-forest-800 hover:underline"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {!isSuspendedOrInactive && (
              <button
                type="button"
                onClick={handleSubmitForReview}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Submit / Resubmit Application for Admin Review
              </button>
            )}
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3"
          >
            <h2 className="text-base font-semibold text-navy-900">
              Change Password (Simulated)
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              Update Password
            </button>
          </form>
        </div>
      </div>

      <DocumentPreviewModal
        document={previewDoc}
        organisationName={currentOrganisation.name}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmDialog
        open={confirmSensitiveSave}
        onClose={() => setConfirmSensitiveSave(false)}
        onConfirm={performSave}
        title="Trigger Admin Re-Verification?"
        message="You modified sensitive organisation details (name, registration number, address, or provider capabilities). Saving these changes resets verification_status to PENDING until an Admin reviews your resubmission."
        confirmLabel="Save & Trigger Re-Verification"
        tone="primary"
      />
    </div>
  );
};
