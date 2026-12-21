import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Download,
  Eye,
  Landmark,
  Mail,
  Phone,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Organisation } from '../../types';
import { fetchProtectedDataUrl } from '../../services/api/apiClient';
import { Modal } from '../dialogs/Modal';

interface TrustDonationDetailsCardProps {
  organisation: Organisation;
  compact?: boolean;
}

function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

export const TrustDonationDetailsCard: React.FC<TrustDonationDetailsCardProps> = ({
  organisation,
  compact = false,
}) => {
  const { tr } = useLanguage();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrDisplayUrl, setQrDisplayUrl] = useState<string>(organisation.upiQrCodeDataUrl || '');

  useEffect(() => {
    let active = true;
    const raw = organisation.upiQrCodeDataUrl;
    if (!raw) {
      setQrDisplayUrl('');
      return;
    }
    if (raw.startsWith('data:') || raw.startsWith('blob:')) {
      setQrDisplayUrl(raw);
      return;
    }
    fetchProtectedDataUrl(raw)
      .then((url) => {
        if (active) setQrDisplayUrl(url);
      })
      .catch(() => {
        if (active) setQrDisplayUrl('');
      });
    return () => {
      active = false;
    };
  }, [organisation.upiQrCodeDataUrl]);

  useEffect(() => {
    if (!copiedField) return;
    const timer = window.setTimeout(() => setCopiedField(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedField]);

  const handleCopy = async (field: string, value?: string) => {
    const trimmed = value?.trim();
    if (!trimmed) return;
    const ok = await copyTextToClipboard(trimmed);
    if (ok) {
      setCopiedField(field);
    }
  };

  const bankLine = [organisation.bankName?.trim(), organisation.branchName?.trim()]
    .filter(Boolean)
    .join(', ');

  const accountName = organisation.accountHolderName?.trim() || organisation.name;
  const accountNumber = organisation.accountNumber?.trim();
  const ifscCode = organisation.ifscCode?.trim()?.toUpperCase();
  const upiId = organisation.upiId?.trim();
  const acceptsMoney =
    organisation.acceptsMoneyDonations ??
    Boolean(bankLine || accountNumber || ifscCode || upiId);
  const hasQr = Boolean(qrDisplayUrl || organisation.upiQrCodeDataUrl);
  const downloadName =
    organisation.upiQrCodeFileName?.trim() ||
    `${organisation.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-upi-qr.png`;

  return (
    <>
      <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-4 space-y-3.5 text-xs">
        {/* Header & Contact */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E5E9E6] pb-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Building2 className="h-4 w-4 text-[#126B43]" />
              <p className="text-sm font-bold text-[#182329]">{organisation.name}</p>
            </div>
            <div className="flex flex-col gap-1 text-[#46524E]">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-[#64716D]" />
                <span>
                  <strong className="font-medium text-[#182329]">
                    {tr('Contact:', 'தொடர்பு:')}
                  </strong>{' '}
                  {organisation.contactPerson} ({organisation.contactPhone})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#64716D]" />
                <span>
                  <strong className="font-medium text-[#182329]">Email:</strong>{' '}
                  <a
                    href={`mailto:${organisation.contactEmail}`}
                    className="text-[#126B43] hover:underline"
                  >
                    {organisation.contactEmail}
                  </a>
                </span>
              </span>
              <span className="text-[#46524E]">
                <strong className="font-medium text-[#182329]">
                  {tr('Official Trust Desk:', 'அதிகாரப்பூர்வ Trust தொடர்பு:')}
                </strong>{' '}
                {organisation.contactPerson} ({organisation.contactPhone})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {organisation.verificationStatus === 'APPROVED' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DFF2E3] px-2.5 py-0.5 text-[11px] font-semibold text-[#176B3C]">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified Trust
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                acceptsMoney
                  ? 'border-[#C6E6CC] bg-[#DFF2E3] text-[#176B3C]'
                  : 'border-[#D8DFDA] bg-white text-[#5B6763]'
              }`}
            >
              {acceptsMoney
                ? tr('Accepts Money Donations', 'பண நன்கொடை ஏற்கிறது')
                : tr('Food & Goods Only', 'உணவு & பொருட்கள் மட்டும்')}
            </span>
          </div>
        </div>

        {!acceptsMoney ? (
          <div className="rounded-lg border border-dashed border-[#D8DFDA] bg-white p-4 text-xs text-[#46524E] space-y-1">
            <p className="font-semibold text-[#182329]">
              {tr(
                'Direct Money Donations Are Not Enabled for This Trust',
                'இந்த Trust நேரடி பண நன்கொடை வசதியை இயக்கவில்லை',
              )}
            </p>
            <p className="text-[#64716D]">
              {tr(
                'This trust currently coordinates Food & Goods donations only and has not enabled direct monetary contributions in its Trust Profile. Please reach out via the official contact details above or share Food/Goods offers instead.',
                'இந்த Trust தற்போது உணவு மற்றும் பொருள் நன்கொடைகளை மட்டுமே ஒருங்கிணைக்கிறது. மேலே உள்ள தொடர்பு எண் மூலம் தொடர்பு கொள்ளலாம்.',
              )}
            </p>
          </div>
        ) : (
          <>

        {/* Bank Transfer Details */}
        <div className="rounded-lg border border-[#E5E9E6] bg-white p-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#46524E]">
            <Landmark className="h-3.5 w-3.5 text-[#126B43]" />
            {tr('Bank Transfer Information', 'Bank பரிமாற்ற விவரங்கள்')}
          </div>
          <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
            <div>
              <span className="block text-[11px] text-[#64716D]">
                {tr('Bank & Branch', 'Bank & கிளை')}
              </span>
              <span className="font-semibold text-[#182329]">
                {bankLine || tr('Not specified by trust', 'குறிப்பிடப்படவில்லை')}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-[#64716D]">Account Name</span>
              <span className="font-semibold text-[#182329]">{accountName}</span>
            </div>
            <div>
              <span className="block text-[11px] text-[#64716D]">Account Number</span>
              {accountNumber ? (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold text-[#182329]">{accountNumber}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('account', accountNumber)}
                    className="inline-flex items-center gap-1 rounded border border-[#D8DFDA] bg-[#F7F8F6] px-1.5 py-0.5 text-[10px] font-medium text-[#46524E] hover:bg-[#E5E9E6]"
                    title="Copy Account Number"
                  >
                    {copiedField === 'account' ? (
                      <>
                        <Check className="h-3 w-3 text-[#126B43]" /> {tr('Copied', 'நகலெடுக்கப்பட்டது')}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> {tr('Copy', 'நகலெடு')}
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <span className="text-[#64716D]">{tr('Not specified', 'குறிப்பிடப்படவில்லை')}</span>
              )}
            </div>
            <div>
              <span className="block text-[11px] text-[#64716D]">IFSC Code</span>
              {ifscCode ? (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold text-[#182329]">{ifscCode}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('ifsc', ifscCode)}
                    className="inline-flex items-center gap-1 rounded border border-[#D8DFDA] bg-[#F7F8F6] px-1.5 py-0.5 text-[10px] font-medium text-[#46524E] hover:bg-[#E5E9E6]"
                    title="Copy IFSC Code"
                  >
                    {copiedField === 'ifsc' ? (
                      <>
                        <Check className="h-3 w-3 text-[#126B43]" /> {tr('Copied', 'நகலெடுக்கப்பட்டது')}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> {tr('Copy', 'நகலெடு')}
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <span className="text-[#64716D]">{tr('Not specified', 'குறிப்பிடப்படவில்லை')}</span>
              )}
            </div>
          </div>
        </div>

        {/* Official UPI ID & UPI QR Code */}
        <div className="rounded-lg border border-[#E5E9E6] bg-white p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="block text-[11px] font-medium text-[#64716D]">
                {tr('Official UPI ID', 'அதிகாரப்பூர்வ UPI ID')}
              </span>
              {upiId ? (
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#182329]">{upiId}</p>
              ) : (
                <p className="mt-0.5 text-xs text-[#64716D]">
                  {tr('No UPI ID configured yet', 'UPI ID இன்னும் அமைக்கப்படவில்லை')}
                </p>
              )}
            </div>
            {upiId && (
              <button
                type="button"
                onClick={() => handleCopy('upi', upiId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFDA] bg-[#F7F8F6] px-3 py-1.5 text-xs font-semibold text-[#182329] hover:border-[#126B43] hover:text-[#126B43]"
              >
                {copiedField === 'upi' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#126B43]" /> {tr('Copied UPI ID', 'நகலெடுக்கப்பட்டது')}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> {tr('Copy UPI ID', 'UPI ID நகலெடு')}
                  </>
                )}
              </button>
            )}
          </div>

          <div className="border-t border-[#E5E9E6] pt-3">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-[#46524E]">
              UPI QR Code
            </span>
            {hasQr && qrDisplayUrl ? (
              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={qrDisplayUrl}
                  alt={`${organisation.name} UPI QR Code`}
                  className="h-24 w-24 rounded-lg border border-[#E5E9E6] bg-white object-contain p-1"
                />
                <div className="space-y-2">
                  <p className="text-[11px] text-[#64716D]">
                    {tr('Uploaded official trust UPI QR image', 'Trust-ன் அதிகாரப்பூர்வ UPI QR படம்')}
                    {organisation.upiQrCodeFileName ? ` (${organisation.upiQrCodeFileName})` : ''}.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setQrModalOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs font-semibold text-[#182329] hover:bg-[#F7F8F6]"
                    >
                      <Eye className="h-3.5 w-3.5" /> {tr('View QR', 'QR பார்க்க')}
                    </button>
                    <a
                      href={qrDisplayUrl}
                      download={downloadName}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0E5837]"
                    >
                      <Download className="h-3.5 w-3.5" /> {tr('Download QR', 'QR பதிவிறக்கு')}
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-lg border border-dashed border-[#D8DFDA] bg-[#F7F8F6] px-3 py-2.5 text-[11px] text-[#64716D]">
                <QrCode className="h-4 w-4 shrink-0 text-[#64716D]" />
                <span>
                  {tr(
                    'No UPI QR code uploaded yet by this trust. You can still use the Official UPI ID or bank transfer details above.',
                    'இந்த Trust இன்னும் UPI QR Code upload செய்யவில்லை. மேலே உள்ள UPI ID அல்லது Bank விவரங்களைப் பயன்படுத்தலாம்.',
                  )}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Preferred Donation Payment Instructions */}
        <div className="rounded-lg border border-[#E5E9E6] bg-white p-3 text-[#46524E] leading-relaxed">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#46524E] mb-1">
            {tr('Payment Methods & Instructions', 'பணப் பரிமாற்ற முறை & வழிமுறைகள்')}
          </span>
          <p>
            {organisation.officialDonationInstructions?.trim() ||
              tr(
                'Contact the trust office directly for preferred external payment instructions.',
                'விருப்பமான பணப் பரிமாற்ற வழிமுறைகளுக்கு Trust அலுவலகத்தை நேரடியாகத் தொடர்பு கொள்ளவும்.',
              )}
          </p>
        </div>

        <p className="text-[11px] text-[#64716D]">
          {tr(
            'Direct trust transfer occurs outside Pagirvu. Submitting the form only records your reported contribution for trust verification — it does not process a payment.',
            'நேரடி பணப் பரிமாற்றம் Pagirvu-க்கு வெளியே நடைபெறும். இந்தப் படிவம் உங்கள் பதிவை Trust சரிபார்ப்புக்காகப் பதிவு செய்ய மட்டுமே.',
          )}
        </p>
          </>
        )}
      </div>

      <Modal
        open={qrModalOpen && Boolean(qrDisplayUrl)}
        onClose={() => setQrModalOpen(false)}
        title={`UPI QR Code – ${organisation.name}`}
        subtitle={upiId ? `Official UPI ID: ${upiId}` : undefined}
        maxWidth="md"
      >
        {qrDisplayUrl && (
          <div className="flex flex-col items-center space-y-4 text-center">
            <img
              src={qrDisplayUrl}
              alt={`${organisation.name} Official UPI QR`}
              className="max-h-80 w-full max-w-xs rounded-xl border border-[#E5E9E6] bg-white object-contain p-2"
            />
            {upiId && (
              <div className="w-full rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-2 text-xs">
                <span className="text-[#64716D]">Official UPI ID: </span>
                <span className="font-mono font-semibold text-[#182329]">{upiId}</span>
              </div>
            )}
            <div className="flex w-full justify-end gap-2">
              {upiId && (
                <button
                  type="button"
                  onClick={() => handleCopy('modal-upi', upiId)}
                  className="pg-btn-secondary text-xs"
                >
                  {copiedField === 'modal-upi' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#126B43]" /> Copied UPI ID
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy UPI ID
                    </>
                  )}
                </button>
              )}
              <a
                href={qrDisplayUrl}
                download={downloadName}
                className="pg-btn-primary text-xs"
              >
                <Download className="h-3.5 w-3.5" /> Download QR
              </a>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
