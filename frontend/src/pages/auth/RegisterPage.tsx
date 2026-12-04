import React, { useState } from 'react';
import { Building2, CheckCircle2, FileUp, ShieldCheck, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import {
  DocumentType,
  OrganisationType,
  ProviderClassification,
} from '../../types';
import { DOCUMENT_TYPE_LABELS } from '../../utils/format';

export const RegisterPage: React.FC = () => {
  const { runAction } = useDemoApp();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [organisationType, setOrganisationType] = useState<OrganisationType>('PROVIDER');
  const [orgName, setOrgName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Chennai');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const [fullName, setFullName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');

  const [offersFood, setOffersFood] = useState(true);
  const [offersGoods, setOffersGoods] = useState(false);
  const [providerClassification, setProviderClassification] =
    useState<ProviderClassification | ''>('REGULAR');

  const [docType, setDocType] = useState<DocumentType>('ORG_REGISTRATION');
  const [customDocLabel, setCustomDocLabel] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    fileName: string;
    contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
    fileSizeBytes: number;
  } | null>(null);
  const [submitImmediately, setSubmitImmediately] = useState(true);
  const [error, setError] = useState('');

  const availableDocTypes: DocumentType[] =
    organisationType === 'NGO'
      ? ['TRUST_NGO_REGISTRATION', 'ORG_REGISTRATION', 'OTHER']
      : offersFood
        ? ['ORG_REGISTRATION', 'FSSAI_LICENSE', 'OTHER']
        : ['ORG_REGISTRATION', 'OTHER'];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const allowed: ('application/pdf' | 'image/jpeg' | 'image/png')[] = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ];
    if (!allowed.includes(file.type as 'application/pdf' | 'image/jpeg' | 'image/png')) {
      setError('Only PDF, JPG, or PNG files are allowed (max 5 MB).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must not exceed 5 MB.');
      return;
    }
    setSelectedFile({
      fileName: file.name,
      contentType: file.type as 'application/pdf' | 'image/jpeg' | 'image/png',
      fileSizeBytes: file.size,
    });
  };

  const handleAttachSampleDoc = () => {
    setError('');
    setSelectedFile({
      fileName:
        organisationType === 'NGO'
          ? 'sample_trust_registration.pdf'
          : offersFood
            ? 'sample_fssai_and_registration.pdf'
            : 'sample_company_registration.pdf',
      contentType: 'application/pdf',
      fileSizeBytes: 840200,
    });
  };

  const validateStep1 = () => {
    setError('');
    if (!orgName.trim() || !registrationNumber.trim() || !address.trim() || !city.trim()) {
      setError('Please complete all required organisation fields.');
      return false;
    }
    if (organisationType === 'PROVIDER' && !offersFood && !offersGoods) {
      setError('Providers must enable at least Food or Goods donation capability.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    setError('');
    if (
      !fullName.trim() ||
      !loginEmail.trim() ||
      !userPhone.trim() ||
      !contactEmail.trim() ||
      !contactPhone.trim()
    ) {
      setError('Please complete all primary user and contact details.');
      return false;
    }
    if (submitImmediately && !selectedFile) {
      setError(
        'At least one supporting verification document is required to submit for Admin review (or uncheck submit immediately to save as PENDING draft).',
      );
      return false;
    }
    return true;
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const ok = runAction((s) =>
      pagirvuMockService.registerOrganisation(s, {
        organisationType,
        orgName,
        registrationNumber,
        address,
        city,
        contactEmail,
        contactPhone,
        fullName,
        loginEmail,
        userPhone,
        offersFood,
        offersGoods,
        providerClassification:
          organisationType === 'PROVIDER'
            ? (providerClassification || null)
            : null,
        initialDoc: selectedFile
          ? {
              documentType: docType,
              customDocumentLabel: docType === 'OTHER' ? customDocLabel : undefined,
              ...selectedFile,
            }
          : undefined,
        submitImmediately,
      }),
    );
    if (ok) {
      navigate(organisationType === 'PROVIDER' ? '/provider' : '/ngo');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          Phase 1 – Organisation Onboarding
        </span>
        <h1 className="mt-1 text-3xl font-bold text-navy-900">
          Register Your Organisation on Pagirvu
        </h1>
        <p className="mt-1 text-sm text-[#64716D]">
          Public registration supports Provider and Trust / NGO organisations only (1 organisation +
          1 primary user account). New registrations start in <strong>PENDING</strong> status.
        </p>
      </div>

      {/* Stepper */}
      <div className="mb-6 grid grid-cols-3 gap-2">
        {[
          { num: 1, label: '1. Organisation & Type' },
          { num: 2, label: '2. Primary User & Docs' },
          { num: 3, label: '3. Review & Submit' },
        ].map((item) => (
          <div
            key={item.num}
            className={`rounded-lg border px-3 py-2.5 text-center text-xs font-semibold ${
              step === item.num
                ? 'border-[#126B43] bg-[#126B43] text-white'
                : step > item.num
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-[#E5E9E6] bg-white text-[#64716D]'
            }`}
          >
            {item.label}
          </div>
        ))}
      </div>

      <form
        onSubmit={handleFinalSubmit}
        className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] sm:p-8"
      >
        {error && (
          <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#64716D]">
                Select Organisation Type *
              </label>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setOrganisationType('PROVIDER');
                    setDocType('ORG_REGISTRATION');
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left ${
                    organisationType === 'PROVIDER'
                      ? 'border-[#126B43] bg-forest-50/70 ring-1 ring-forest-900'
                      : 'border-[#E5E9E6] hover:bg-[#F7F8F6]'
                  }`}
                >
                  <Building2 className="mt-0.5 h-5 w-5 text-forest-800" />
                  <div>
                    <p className="text-sm font-semibold text-navy-900">Donor / Provider</p>
                    <p className="mt-0.5 text-xs text-[#64716D]">
                      Companies, cafeterias, hotels, caterers, or corporate goods donors.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOrganisationType('NGO');
                    setDocType('TRUST_NGO_REGISTRATION');
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left ${
                    organisationType === 'NGO'
                      ? 'border-[#126B43] bg-forest-50/70 ring-1 ring-forest-900'
                      : 'border-[#E5E9E6] hover:bg-[#F7F8F6]'
                  }`}
                >
                  <Users className="mt-0.5 h-5 w-5 text-forest-800" />
                  <div>
                    <p className="text-sm font-semibold text-navy-900">Trust / NGO</p>
                    <p className="mt-0.5 text-xs text-[#64716D]">
                      Charitable trusts and non-governmental organisations publishing needs.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Legal Organisation Name *
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="e.g., Horizon Hospitality Services"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Registration / Trust / CIN Number *
                </label>
                <input
                  type="text"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="e.g., UDYAM-TN-02-001122"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#46524E]">
                  Registered Address *
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="Street, area, postal code"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">City *</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                />
              </div>
            </div>

            {organisationType === 'PROVIDER' && (
              <div className="space-y-4 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    Donation Capabilities (Select one or both) *
                  </label>
                  <div className="mt-2 flex flex-wrap gap-4">
                    <label className="inline-flex items-center gap-2 text-sm text-[#46524E]">
                      <input
                        type="checkbox"
                        checked={offersFood}
                        onChange={(e) => setOffersFood(e.target.checked)}
                        className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                      />
                      Offers Prepared Food (Surplus / Planned)
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-[#46524E]">
                      <input
                        type="checkbox"
                        checked={offersGoods}
                        onChange={(e) => setOffersGoods(e.target.checked)}
                        className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                      />
                      Offers Essential Goods &amp; Gifts
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    Provider Classification (Optional for goods-only providers)
                  </label>
                  <select
                    value={providerClassification}
                    onChange={(e) =>
                      setProviderClassification(e.target.value as ProviderClassification | '')
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm sm:max-w-xs"
                  >
                    <option value="">Not applicable (Goods-only)</option>
                    <option value="REGULAR">Regular (Cafeteria / Hotel / Kitchen)</option>
                    <option value="EVENT_BASED">Event-Based (Caterer / Venue)</option>
                    <option value="BOTH">Both Regular &amp; Event-Based</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => validateStep1() && setStep(2)}
                className="rounded-lg bg-[#126B43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
              >
                Continue to User &amp; Documents →
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Primary User Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder="Full name"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Login Email (Read-only in Phase 1) *
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder="login@org.demo"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">User Phone *</label>
                <input
                  type="tel"
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder="+91 98400 00000"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Organisation Contact Email *
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder="contact@org.demo"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Organisation Contact Phone *
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder="+91 98400 00000"
                />
              </div>
            </div>

            {/* Verification Document Upload */}
            <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <FileUp className="h-4 w-4 text-forest-800" />
                  Supporting Verification Document (PDF / JPG / PNG, max 5 MB)
                </div>
                <button
                  type="button"
                  onClick={handleAttachSampleDoc}
                  className="rounded-md border border-[#D8DFDA] bg-white px-2.5 py-1 text-xs font-medium text-navy-900 hover:bg-[#F1F5F3]"
                >
                  Attach Demo File
                </button>
              </div>
              <p className="text-xs text-[#64716D]">
                {organisationType === 'PROVIDER' && offersFood
                  ? 'FSSAI license options are shown because food donation capability is enabled.'
                  : 'Select an appropriate supporting document for your organisation type.'}
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#46524E]">Document Type</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as DocumentType)}
                    className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
                  >
                    {availableDocTypes.map((dt) => (
                      <option key={dt} value={dt}>
                        {DOCUMENT_TYPE_LABELS[dt]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46524E]">Choose File</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={handleFileChange}
                    className="mt-1 block w-full text-xs text-[#64716D] file:mr-3 file:rounded-md file:border file:border-[#D8DFDA] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium"
                  />
                </div>
              </div>

              {docType === 'OTHER' && (
                <div>
                  <label className="block text-xs font-medium text-[#46524E]">
                    Custom Document Description
                  </label>
                  <input
                    type="text"
                    value={customDocLabel}
                    onChange={(e) => setCustomDocLabel(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
                    placeholder="e.g., Municipal Trade Permit"
                  />
                </div>
              )}

              {selectedFile && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                  Attached: <strong>{selectedFile.fileName}</strong>
                </div>
              )}

              <label className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-navy-900">
                <input
                  type="checkbox"
                  checked={submitImmediately}
                  onChange={(e) => setSubmitImmediately(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                />
                Submit immediately for Admin verification queue (requires at least 1 document)
              </label>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-sm font-medium text-[#46524E] hover:bg-[#F7F8F6]"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => validateStep2() && setStep(3)}
                className="rounded-lg bg-[#126B43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
              >
                Review &amp; Submit →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-forest-900">
              <ShieldCheck className="h-5 w-5" />
              Review Organisation Application Before Creating Simulated Account
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#64716D]">Organisation Type</p>
                <p className="font-semibold text-navy-900">{organisationType}</p>
              </div>
              <div>
                <p className="text-xs text-[#64716D]">Organisation Name</p>
                <p className="font-semibold text-navy-900">{orgName}</p>
              </div>
              <div>
                <p className="text-xs text-[#64716D]">Registration Number</p>
                <p className="font-medium text-navy-900">{registrationNumber}</p>
              </div>
              <div>
                <p className="text-xs text-[#64716D]">Primary User &amp; Login Email</p>
                <p className="font-medium text-navy-900">
                  {fullName} ({loginEmail})
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-[#64716D]">Address</p>
                <p className="font-medium text-navy-900">
                  {address}, {city}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-[#64716D]">Document &amp; Initial Status</p>
                <p className="font-medium text-navy-900">
                  {selectedFile ? `${selectedFile.fileName} (${DOCUMENT_TYPE_LABELS[docType]})` : 'None yet (Draft)'} •{' '}
                  {submitImmediately
                    ? 'Will enter Admin Pending Queue immediately'
                    : 'Saved as PENDING Draft (not yet in Admin queue)'}
                </p>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-sm font-medium text-[#46524E] hover:bg-[#F7F8F6]"
              >
                ← Back
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#126B43] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
              >
                Create Simulated Account
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
