import React, { useRef, useState } from 'react';
import { Landmark, QrCode, Trash2, Upload } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { readQrImageAsDataUrl } from '../../utils/qrUpload';
import { getTrustPaymentFieldErrors, TrustPaymentFieldKey } from '../../utils/validation';

export interface TrustPaymentFormValues {
  bankName: string;
  branchName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  upiQrCodeDataUrl: string;
  upiQrCodeFileName: string;
  upiQrFile?: File | null;
  officialDonationInstructions: string;
}

export const EMPTY_TRUST_PAYMENT_VALUES: TrustPaymentFormValues = {
  bankName: '',
  branchName: '',
  accountHolderName: '',
  accountNumber: '',
  ifscCode: '',
  upiId: '',
  upiQrCodeDataUrl: '',
  upiQrCodeFileName: '',
  upiQrFile: null,
  officialDonationInstructions: '',
};

interface TrustPaymentFieldsSectionProps {
  values: TrustPaymentFormValues;
  onChange: (next: TrustPaymentFormValues) => void;
  acceptsMoneyDonations?: boolean;
  onToggleAcceptsMoneyDonations?: (enabled: boolean) => void;
  required?: boolean;
  showErrors?: boolean;
  title?: string;
  subtitle?: string;
}

export const TrustPaymentFieldsSection: React.FC<TrustPaymentFieldsSectionProps> = ({
  values,
  onChange,
  acceptsMoneyDonations = true,
  onToggleAcceptsMoneyDonations,
  required = true,
  showErrors = false,
  title,
  subtitle,
}) => {
  const { tr } = useLanguage();
  const resolvedTitle = title ?? tr('Donation & Payment Details (Optional)', 'பண நன்கொடை & Bank / UPI விவரங்கள் (விருப்பத்திற்குரியது)');
  const resolvedSubtitle =
    subtitle ??
    tr(
      'Only needed if your trust wants to receive direct external money donations.',
      'உங்கள் Trust நேரடி பண நன்கொடைகளைப் பெற விரும்பினால் மட்டும் நிரப்பவும்.',
    );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const reqMark = required ? ' *' : '';
  const allErrors = required && acceptsMoneyDonations ? getTrustPaymentFieldErrors(values) : {};

  const getVisibleError = (key: TrustPaymentFieldKey, currentVal: string): string | undefined => {
    const err = allErrors[key];
    if (!err) return undefined;
    return showErrors || currentVal.trim().length > 0 ? err : undefined;
  };

  const errInputCls = (hasErr: boolean) =>
    hasErr ? '!border-rose-500 !bg-rose-50/40 focus:!border-rose-600 focus:!ring-rose-500/20' : '';

  const updateField = <K extends keyof TrustPaymentFormValues>(
    field: K,
    val: TrustPaymentFormValues[K],
  ) => {
    onChange({ ...values, [field]: val });
  };

  const handleQrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrError(null);
    try {
      const { dataUrl, fileName, rawFile } = await readQrImageAsDataUrl(file);
      onChange({
        ...values,
        upiQrCodeDataUrl: dataUrl,
        upiQrCodeFileName: fileName,
        upiQrFile: rawFile ?? file,
      });
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Unable to upload QR image.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClearQr = () => {
    setQrError(null);
    onChange({
      ...values,
      upiQrCodeDataUrl: '',
      upiQrCodeFileName: '',
    });
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6]/70 p-4 sm:p-5">
      <div className="border-b border-[#E5E9E6] pb-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#126B43]" />
              <h3 className="text-sm font-semibold text-[#182329]">{resolvedTitle}</h3>
            </div>
            {resolvedSubtitle && <p className="mt-0.5 text-xs text-[#64716D]">{resolvedSubtitle}</p>}
          </div>
          {onToggleAcceptsMoneyDonations && (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                acceptsMoneyDonations
                  ? 'border-[#C6E6CC] bg-[#DFF2E3] text-[#176B3C]'
                  : 'border-[#D8DFDA] bg-white text-[#5B6763]'
              }`}
            >
              {acceptsMoneyDonations
                ? tr('Accepting Money Donations', 'பண நன்கொடை ஏற்கிறது')
                : tr('Not Accepting Money Donations', 'பண நன்கொடை இயக்கப்படவில்லை')}
            </span>
          )}
        </div>

        {onToggleAcceptsMoneyDonations && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#D8DFDA] bg-white p-3 text-xs">
            <input
              type="checkbox"
              checked={acceptsMoneyDonations}
              onChange={(e) => onToggleAcceptsMoneyDonations(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#D8DFDA] text-[#126B43] focus:ring-[#126B43]"
            />
            <div>
              <span className="font-semibold text-[#182329]">
                {tr(
                  'Enable direct external money donations for our trust',
                  'எங்கள் Trust-க்கு நேரடி பண நன்கொடைகளை இயக்கவும்',
                )}
              </span>
              <p className="mt-0.5 text-[#64716D]">
                {tr(
                  'Optional — leave unchecked if your trust only receives Food & Goods. You can enable or update this status anytime from Trust Profile Settings.',
                  'விருப்பத்திற்குரியது — உணவு & பொருட்கள் மட்டும் பெறுவதென்றால் இதைத் தேர்வு செய்ய வேண்டாம். எப்போது வேண்டுமானாலும் Profile-ல் மாற்றலாம்.',
                )}
              </p>
            </div>
          </label>
        )}
      </div>

      {!acceptsMoneyDonations ? (
        <div className="rounded-lg border border-dashed border-[#D8DFDA] bg-white p-4 text-xs text-[#5B6763]">
          {tr(
            'Money donations are currently disabled for this trust. No bank account or UPI details are required — turn on the option above whenever you wish to accept direct monetary transfers from donors.',
            'தற்போது இந்த Trust-க்கு பண நன்கொடை நிறுத்தி வைக்கப்பட்டுள்ளது. Bank அல்லது UPI விவரங்கள் தேவையில்லை.',
          )}
        </div>
      ) : (
        <>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[#182329]">
            Bank Name{reqMark}
          </label>
          <input
            type="text"
            required={required}
            aria-invalid={Boolean(getVisibleError('bankName', values.bankName))}
            value={values.bankName}
            onChange={(e) => updateField('bankName', e.target.value)}
            placeholder="e.g. Canara Bank"
            className={`pg-input mt-1 ${errInputCls(Boolean(getVisibleError('bankName', values.bankName)))}`}
          />
          {getVisibleError('bankName', values.bankName) && (
            <p className="mt-1 text-[11px] font-medium text-rose-700">
              {getVisibleError('bankName', values.bankName)}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#182329]">
            Branch Name{reqMark}
          </label>
          <input
            type="text"
            required={required}
            aria-invalid={Boolean(getVisibleError('branchName', values.branchName))}
            value={values.branchName}
            onChange={(e) => updateField('branchName', e.target.value)}
            placeholder="e.g. Tambaram"
            className={`pg-input mt-1 ${errInputCls(Boolean(getVisibleError('branchName', values.branchName)))}`}
          />
          {getVisibleError('branchName', values.branchName) && (
            <p className="mt-1 text-[11px] font-medium text-rose-700">
              {getVisibleError('branchName', values.branchName)}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#182329]">
            Account Holder Name{reqMark}
          </label>
          <input
            type="text"
            required={required}
            aria-invalid={Boolean(getVisibleError('accountHolderName', values.accountHolderName))}
            value={values.accountHolderName}
            onChange={(e) => updateField('accountHolderName', e.target.value)}
            placeholder="e.g. Annai Charitable Trust"
            className={`pg-input mt-1 ${errInputCls(Boolean(getVisibleError('accountHolderName', values.accountHolderName)))}`}
          />
          {getVisibleError('accountHolderName', values.accountHolderName) && (
            <p className="mt-1 text-[11px] font-medium text-rose-700">
              {getVisibleError('accountHolderName', values.accountHolderName)}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#182329]">
            Account Number{reqMark}
          </label>
          <input
            type="text"
            required={required}
            aria-invalid={Boolean(getVisibleError('accountNumber', values.accountNumber))}
            value={values.accountNumber}
            onChange={(e) => updateField('accountNumber', e.target.value)}
            placeholder="e.g. 0945101048291"
            className={`pg-input mt-1 font-mono ${errInputCls(Boolean(getVisibleError('accountNumber', values.accountNumber)))}`}
          />
          {getVisibleError('accountNumber', values.accountNumber) && (
            <p className="mt-1 text-[11px] font-medium text-rose-700">
              {getVisibleError('accountNumber', values.accountNumber)}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#182329]">
            IFSC Code{reqMark}
          </label>
          <input
            type="text"
            required={required}
            aria-invalid={Boolean(getVisibleError('ifscCode', values.ifscCode))}
            value={values.ifscCode}
            onChange={(e) => updateField('ifscCode', e.target.value.toUpperCase())}
            placeholder="e.g. CNRB0000945"
            className={`pg-input mt-1 font-mono uppercase ${errInputCls(Boolean(getVisibleError('ifscCode', values.ifscCode)))}`}
          />
          {getVisibleError('ifscCode', values.ifscCode) && (
            <p className="mt-1 text-[11px] font-medium text-rose-700">
              {getVisibleError('ifscCode', values.ifscCode)}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#182329]">
            UPI ID{reqMark}
          </label>
          <input
            type="text"
            required={required}
            aria-invalid={Boolean(getVisibleError('upiId', values.upiId))}
            value={values.upiId}
            onChange={(e) => updateField('upiId', e.target.value)}
            placeholder="e.g. annaicharitable@cnrb"
            className={`pg-input mt-1 font-mono ${errInputCls(Boolean(getVisibleError('upiId', values.upiId)))}`}
          />
          {getVisibleError('upiId', values.upiId) && (
            <p className="mt-1 text-[11px] font-medium text-rose-700">
              {getVisibleError('upiId', values.upiId)}
            </p>
          )}
        </div>
      </div>

      {/* UPI QR Code Upload */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-[#182329]">
          UPI QR Code Upload ({tr('Optional — PNG, JPG, WEBP up to 2 MB', 'விருப்பம் — PNG, JPG, WEBP • அதிகபட்சம் 2 MB')})
        </label>
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[#D8DFDA] bg-white p-3.5">
          {values.upiQrCodeDataUrl ? (
            <>
              <img
                src={values.upiQrCodeDataUrl}
                alt="Uploaded Trust UPI QR Preview"
                className="h-20 w-20 rounded-lg border border-[#E5E9E6] object-contain p-1"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-xs font-medium text-[#182329]">
                  {values.upiQrCodeFileName || 'uploaded-upi-qr.png'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1 text-xs font-medium text-[#182329] hover:bg-[#F7F8F6]">
                    <Upload className="h-3.5 w-3.5" /> {tr('Replace QR', 'QR மாற்று')}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleQrFileChange}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleClearQr}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> {tr('Remove', 'நீக்கு')}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-[#64716D]">
                <QrCode className="h-5 w-5 text-[#64716D]" />
                <span>
                  {tr(
                    'Upload your official trust UPI QR image so donors can view or download it.',
                    'Donors எளிதாக scan செய்ய Trust-ன் அதிகாரப்பூர்வ UPI QR படத்தை upload செய்க.',
                  )}
                </span>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8DFDA] bg-[#F7F8F6] px-3 py-1.5 text-xs font-semibold text-[#182329] hover:border-[#126B43] hover:text-[#126B43]">
                <Upload className="h-3.5 w-3.5" /> {tr('Upload QR Image', 'QR Image Upload')}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleQrFileChange}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>
        {qrError && <p className="text-xs font-medium text-rose-700">{qrError}</p>}
      </div>

      {/* Preferred Donation Payment Instructions */}
      <div>
        <label className="block text-xs font-medium text-[#182329]">
          {tr('Preferred Donation Payment Instructions', 'விரும்பப்படும் பண நன்கொடை வழிமுறைகள்')}{reqMark}
        </label>
        <textarea
          rows={3}
          required={required}
          aria-invalid={Boolean(
            getVisibleError('officialDonationInstructions', values.officialDonationInstructions),
          )}
          value={values.officialDonationInstructions}
          onChange={(e) => updateField('officialDonationInstructions', e.target.value)}
          placeholder="e.g. Direct bank transfer or cheque at the trust office. Please share UTR/reference after remittance."
          className={`pg-textarea mt-1 ${errInputCls(
            Boolean(
              getVisibleError(
                'officialDonationInstructions',
                values.officialDonationInstructions,
              ),
            ),
          )}`}
        />
        {getVisibleError('officialDonationInstructions', values.officialDonationInstructions) && (
          <p className="mt-1 text-[11px] font-medium text-rose-700">
            {getVisibleError('officialDonationInstructions', values.officialDonationInstructions)}
          </p>
        )}
      </div>
        </>
      )}
    </div>
  );
};
