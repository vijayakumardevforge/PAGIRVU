import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, HandHeart, History, Plus } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { MoneyDonationRecord } from '../../types';
import {
  blockInvalidIntegerKeys,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatEnumLabel,
  formatQuantityUnit,
  NumericInputValue,
  parseNumericInput,
  toDateInputValue,
} from '../../utils/format';

export const NgoMoneyContributionsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr } = useLanguage();
  const [actionTarget, setActionTarget] = useState<{
    record: MoneyDonationRecord;
    mode: 'CONFIRM' | 'DISPUTE';
  } | null>(null);
  const [confirmedAmt, setConfirmedAmt] = useState<NumericInputValue>(0);
  const [ngoNote, setNgoNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const myMoney = state.moneyDonations.filter(
    (m) => m.ngoOrganisationId === currentOrganisation.id,
  );
  const totalReported = myMoney.reduce((s, m) => s + m.reportedAmount, 0);
  const totalConfirmed = myMoney
    .filter((m) => m.confirmationStatus === 'CONFIRMED')
    .reduce((s, m) => s + (m.confirmedAmount ?? 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTarget) return;
    if (actionTarget.mode === 'CONFIRM' && (typeof confirmedAmt !== 'number' || confirmedAmt < 1)) {
      return;
    }
    const finalConfirmedAmt =
      actionTarget.mode === 'DISPUTE'
        ? 0
        : typeof confirmedAmt === 'number'
          ? confirmedAmt
          : 0;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.decideMoneyDonation(
        actionTarget.record.id,
        actionTarget.mode === 'CONFIRM' ? 'CONFIRMED' : 'DISPUTED',
        finalConfirmedAmt,
        ngoNote,
      ),
    );
    if (ok) {
      setActionTarget(null);
      setNgoNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr(
          'Direct Money Contributions (NGO Verification)',
          'நேரடி நிதி பங்களிப்புகள் (NGO சரிபார்ப்பு)',
        )}
        description={tr(
          'Confirm, update, or dispute direct external contributions reported by donor organisations.',
          'Donor நிறுவனங்கள் தெரிவித்த நேரடி வெளிப்புற நிதி பங்களிப்புகளை உறுதிப்படுத்தவும், புதுப்பிக்கவும் அல்லது மறுக்கவும்.',
        )}
      />
      <OrgStatusGateBanner />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E5E9E6] bg-white px-5 py-3.5 text-xs shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="space-y-0.5">
          <p className="font-semibold text-[#182329]">
            {tr('Direct Money Donation Status:', 'நேரடி நிதி நன்கொடை நிலை:')}{' '}
            <span
              className={
                currentOrganisation.acceptsMoneyDonations ? 'text-[#126B43]' : 'text-[#5B6763]'
              }
            >
              {currentOrganisation.acceptsMoneyDonations
                ? tr('Enabled (Accepting Money Donations)', 'இயக்கப்பட்டது (நிதி நன்கொடைகள் ஏற்கப்படுகிறது)')
                : tr('Disabled (Optional — Food & Goods Only)', 'முடக்கப்பட்டது (விருப்பத் தேர்வு — உணவு & பொருட்கள் மட்டும்)')}
            </span>
          </p>
          <p className="text-[#64716D]">
            {currentOrganisation.acceptsMoneyDonations
              ? tr(
                  'Donors can view your official bank & UPI instructions and report external contributions.',
                  'Donors உங்கள் அதிகாரப்பூர்வ Bank & UPI விவரங்களைப் பார்த்து வெளிப்புற பங்களிப்புகளைப் பதிவு செய்யலாம்.',
                )
              : tr(
                  'Enable direct money donations and add bank/UPI details in Trust Profile whenever your trust wishes to accept funds.',
                  'உங்கள் Trust நிதி உதவிகளைப் பெற விரும்பும்போது Trust Profile-இல் நேரடி நிதி நன்கொடையை இயக்கி Bank/UPI விவரங்களைச் சேர்க்கவும்.',
                )}
          </p>
        </div>
        <Link
          to="/ngo/profile"
          className="rounded-lg border border-[#D8DFDA] bg-[#F7F8F6] px-3 py-1.5 font-semibold text-[#182329] hover:border-[#126B43] hover:text-[#126B43]"
        >
          {tr('Update in Trust Profile →', 'Trust Profile-இல் புதுப்பி →')}
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">
              {tr('Donor-Reported Total (Unverified + Verified)', 'Donor தெரிவித்த மொத்தம் (சரிபார்க்கப்பட்டது + நிலுவை)')}
            </p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#94600A]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#94600A] tabular-nums">
            {formatCurrency(totalReported)}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">
              {tr('NGO-Confirmed Total (Verified Receipt)', 'NGO உறுதிப்படுத்திய மொத்தம்')}
            </p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#285D99]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#285D99] tabular-nums">
            {formatCurrency(totalConfirmed)}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {myMoney.map((m) => {
          const donor = state.organisations.find((o) => o.id === m.donorOrganisationId);
          return (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
            >
              <div className="space-y-1 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold text-[#182329]">{donor?.name}</span>
                  <StatusBadge status={m.confirmationStatus} />
                </div>
                <p className="text-[#182329]">
                  {tr('Donor Reported:', 'Donor தெரிவித்தது:')}{' '}
                  <strong>{formatCurrency(m.reportedAmount)}</strong>
                  {m.confirmedAmount !== null && (
                    <>
                      {' '}
                      • {tr('NGO Confirmed:', 'NGO உறுதிப்படுத்தியது:')}{' '}
                      <strong className="text-[#285D99]">
                        {formatCurrency(m.confirmedAmount)}
                      </strong>
                    </>
                  )}{' '}
                  • {tr('Date:', 'தேதி:')} {formatDate(m.contributionDate)}
                </p>
                <p className="text-[12px] text-[#64716D]">
                  {tr('Ref:', 'குறிப்பு:')} {m.referenceNote}
                </p>
                {m.ngoNote && (
                  <p className="text-[12px] text-[#46524E]">
                    {tr('Note:', 'குறிப்பு:')} {m.ngoNote}
                  </p>
                )}
              </div>

              {m.confirmationStatus !== 'CONFIRMED' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActionTarget({ record: m, mode: 'CONFIRM' });
                      setConfirmedAmt(m.reportedAmount);
                      setNgoNote('Direct transfer received in official NGO account.');
                    }}
                    className="pg-btn-primary text-[12px] px-3 py-1.5"
                  >
                    <Check className="h-3.5 w-3.5" /> {tr('Confirm / Update', 'உறுதிசெய் / புதுப்பி')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionTarget({ record: m, mode: 'DISPUTE' });
                      setConfirmedAmt(0);
                      setNgoNote('');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F4C8C4] bg-[#FCE5E3] px-3 py-1.5 text-[12px] font-semibold text-[#B83D35] hover:bg-[#FAD6D3]"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> {tr('Dispute', 'மறுப்பு தெரிவி')}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        title={
          actionTarget?.mode === 'CONFIRM'
            ? tr('Confirm / Update Direct Contribution', 'நேரடி பங்களிப்பை உறுதிசெய் / புதுப்பி')
            : tr('Dispute Reported Contribution', 'தெரிவித்த பங்களிப்பை மறுக்கவும்')
        }
        maxWidth="md"
      >
        {actionTarget && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {actionTarget.mode === 'CONFIRM' && (
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  {tr('Actual Confirmed Amount (INR) *', 'உறுதிப்படுத்தப்பட்ட உண்மைத் தொகை (INR) *')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000000}
                  required
                  value={confirmedAmt}
                  onChange={(e) =>
                    setConfirmedAmt(
                      parseNumericInput(e.target.value, {
                        max: 100000000,
                        integerOnly: false,
                      }),
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('NGO Verification / Dispute Note *', 'NGO சரிபார்ப்பு / மறுப்பு குறிப்பு *')}
              </label>
              <textarea
                rows={3}
                required
                value={ngoNote}
                onChange={(e) => setNgoNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                  actionTarget.mode === 'CONFIRM' ? 'bg-[#126B43]' : 'bg-rose-600'
                }`}
              >
                {actionTarget.mode === 'CONFIRM'
                  ? tr('Confirm Amount', 'தொகையை உறுதிசெய்')
                  : tr('Mark Disputed', 'மறுத்ததாகக் குறி')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export const NgoDistributionRecordsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const [modalTarget, setModalTarget] = useState<{
    category: 'FOOD' | 'GOODS';
    handoverId: string;
    title: string;
    remainingDistributable: number;
    unit: string;
  } | null>(null);
  const [distQty, setDistQty] = useState<NumericInputValue>(1);
  const [distDate, setDistDate] = useState(() => toDateInputValue(new Date()));
  const [beneficiarySummary, setBeneficiarySummary] = useState('');
  const [notes, setNotes] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const myFoodReqIds = new Set(
    state.foodDonationRequests
      .filter((r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED')
      .map((r) => r.id),
  );
  const confirmedFood = state.foodHandovers.filter(
    (h) =>
      myFoodReqIds.has(h.foodDonationRequestId) &&
      h.quantityReceived !== null &&
      h.quantityReceived > 0,
  );

  const myGoodsReqIds = new Set(
    state.goodsDonationRequests
      .filter((r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED')
      .map((r) => r.id),
  );
  const confirmedGoods = state.goodsHandovers.filter(
    (h) =>
      myGoodsReqIds.has(h.goodsDonationRequestId) &&
      h.quantityReceived !== null &&
      h.quantityReceived > 0,
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTarget || typeof distQty !== 'number' || distQty < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createDistributionRecord({
        deliveryId: modalTarget.handoverId,
        distributedQuantity: distQty,
        distributionDate: distDate,
        beneficiarySummary: beneficiarySummary.trim(),
        notes: notes.trim(),
      }),
    );
    if (ok) {
      setModalTarget(null);
      setBeneficiarySummary('');
      setNotes('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Beneficiary Distribution Records', 'பயனாளி விநியோகப் பதிவுகள்')}
        description={tr(
          'Uses confirmed Food and Goods handover receipts. Cumulative distributed quantity can never exceed quantity actually received.',
          'உறுதிப்படுத்தப்பட்ட உணவு மற்றும் பொருட்கள் ஒப்படைப்பு ரசீதுகளைப் பயன்படுத்துகிறது. விநியோகித்த மொத்த அளவு உண்மையில் பெற்ற அளவை விட அதிகமாக இருக்க முடியாது.',
        )}
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">
          {tr('Confirmed Food Receipts Eligible for Distribution', 'விநியோகத்திற்கு தகுதியான உணவு ரசீதுகள்')} ({confirmedFood.length})
        </h2>
        {confirmedFood.map((ho) => {
          const req = state.foodDonationRequests.find((r) => r.id === ho.foodDonationRequestId);
          const offer = req
            ? state.foodDonations.find((f) => f.id === req.foodDonationId)
            : undefined;
          if (!req || !offer) return null;
          const dists = state.foodDistributions.filter(
            (d) => d.foodHandoverConfirmationId === ho.id,
          );
          const alreadyDist = dists.reduce((s, d) => s + d.distributedQuantity, 0);
          const remaining = (ho.quantityReceived ?? 0) - alreadyDist;
          const unitLabel = formatQuantityUnit(offer.quantityUnit, language);

          return (
            <div
              key={ho.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">
                    {offer.foodName} ({ho.batchLabel})
                  </h3>
                  <p className="text-xs text-[#64716D]">
                    {tr('Actually Received:', 'உண்மையில் பெற்றது:')}{' '}
                    <strong>{ho.quantityReceived} {unitLabel}</strong> •{' '}
                    {tr('Distributed:', 'விநியோகித்தது:')} <strong>{alreadyDist}</strong> •{' '}
                    {tr('Remaining Available:', 'மீதமுள்ள அளவு:')}{' '}
                    <strong className="text-forest-800">{remaining}</strong>
                  </p>
                </div>
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalTarget({
                        category: 'FOOD',
                        handoverId: ho.id,
                        title: offer.foodName,
                        remainingDistributable: remaining,
                        unit: offer.quantityUnit,
                      });
                      setDistQty(remaining);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                  >
                    <Plus className="h-3.5 w-3.5" /> {tr('Record Distribution', 'விநியோகம் பதிவு செய்')}
                  </button>
                )}
              </div>

              {dists.length > 0 && (
                <div className="space-y-2 border-t border-[#F1F5F3] pt-3">
                  {dists.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap justify-between gap-2 rounded-lg bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-950"
                    >
                      <span>
                        <HandHeart className="mr-1.5 inline h-3.5 w-3.5 text-forest-800" />
                        <strong>
                          {d.distributedQuantity} {unitLabel}
                        </strong>{' '}
                        — {d.beneficiarySummary}
                      </span>
                      <span className="text-[#64716D]">{formatDate(d.distributionDate)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <h2 className="pt-2 text-base font-semibold text-navy-900">
          {tr('Confirmed Goods Receipts Eligible for Distribution', 'விநியோகத்திற்கு தகுதியான பொருட்கள் ரசீதுகள்')} ({confirmedGoods.length})
        </h2>
        {confirmedGoods.map((ho) => {
          const req = state.goodsDonationRequests.find((r) => r.id === ho.goodsDonationRequestId);
          const offer = req
            ? state.goodsDonations.find((g) => g.id === req.goodsDonationId)
            : undefined;
          if (!req || !offer) return null;
          const dists = state.goodsDistributions.filter(
            (d) => d.goodsHandoverConfirmationId === ho.id,
          );
          const alreadyDist = dists.reduce((s, d) => s + d.distributedQuantity, 0);
          const remaining = (ho.quantityReceived ?? 0) - alreadyDist;
          const unitLabel = formatQuantityUnit(offer.quantityUnit, language);

          return (
            <div
              key={ho.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">
                    {offer.itemName} ({ho.batchLabel})
                  </h3>
                  <p className="text-xs text-[#64716D]">
                    {tr('Actually Received:', 'உண்மையில் பெற்றது:')}{' '}
                    <strong>{ho.quantityReceived} {unitLabel}</strong> •{' '}
                    {tr('Distributed:', 'விநியோகித்தது:')} <strong>{alreadyDist}</strong> •{' '}
                    {tr('Remaining:', 'மீதம்:')}{' '}
                    <strong className="text-forest-800">{remaining}</strong>
                  </p>
                </div>
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalTarget({
                        category: 'GOODS',
                        handoverId: ho.id,
                        title: offer.itemName,
                        remainingDistributable: remaining,
                        unit: offer.quantityUnit,
                      });
                      setDistQty(remaining);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                  >
                    <Plus className="h-3.5 w-3.5" /> {tr('Record Distribution', 'விநியோகம் பதிவு செய்')}
                  </button>
                )}
              </div>

              {dists.length > 0 && (
                <div className="space-y-2 border-t border-[#F1F5F3] pt-3">
                  {dists.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap justify-between gap-2 rounded-lg bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-950"
                    >
                      <span>
                        <strong>
                          {d.distributedQuantity} {unitLabel}
                        </strong>{' '}
                        — {d.beneficiarySummary}
                      </span>
                      <span className="text-[#64716D]">{formatDate(d.distributionDate)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(modalTarget)}
        onClose={() => setModalTarget(null)}
        title={tr(
          `Record Distribution – ${modalTarget?.title}`,
          `விநியோகம் பதிவு செய் – ${modalTarget?.title}`,
        )}
        subtitle={tr(
          `Max remaining from received quantity: ${modalTarget?.remainingDistributable} ${modalTarget ? formatQuantityUnit(modalTarget.unit, language) : ''}`,
          `பெற்ற அளவிலிருந்து அதிகபட்ச மீதம்: ${modalTarget?.remainingDistributable} ${modalTarget ? formatQuantityUnit(modalTarget.unit, language) : ''}`,
        )}
        maxWidth="md"
      >
        {modalTarget && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  {tr('Distributed Qty', 'விநியோகித்த அளவு')} (
                  {formatQuantityUnit(modalTarget.unit, language)}) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={modalTarget.remainingDistributable}
                  required
                  value={distQty}
                  onKeyDown={blockInvalidIntegerKeys}
                  onChange={(e) =>
                    setDistQty(
                      parseNumericInput(e.target.value, {
                        max: modalTarget.remainingDistributable,
                      }),
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  {tr('Distribution Date *', 'விநியோக தேதி *')}
                </label>
                <input
                  type="date"
                  required
                  value={distDate}
                  onChange={(e) => setDistDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Beneficiary Group / Summary *', 'பயனாளி குழு / சுருக்கம் *')}
              </label>
              <input
                type="text"
                required
                value={beneficiarySummary}
                onChange={(e) => setBeneficiarySummary(e.target.value)}
                placeholder={tr(
                  'e.g., 15 elderly residents at Mylapore day-care shelter',
                  'எ.கா., மயிலாப்பூர் காப்பகத்தில் உள்ள 15 முதியோர்கள்',
                )}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Notes', 'குறிப்புகள்')}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalTarget(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
              >
                {tr('Save Distribution Record', 'விநியோகப் பதிவைச் சேமி')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export const NgoHistoryPage: React.FC = () => {
  const { state, currentOrganisation } = useDemoApp();
  const { tr } = useLanguage();
  if (!currentOrganisation) return null;

  const myAudit = state.auditRecords.filter(
    (a) =>
      state.users.some(
        (u) => u.id === a.actorUserId && u.organisationId === currentOrganisation.id,
      ) || a.targetId === currentOrganisation.id,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('NGO Donation History', 'NGO நன்கொடை வரலாறு')}
        description={tr(
          'Chronological log of requirements, requests, receipt confirmations, distributions, and money verifications.',
          'தேவைகள், கோரிக்கைகள், ரசீது உறுதிப்படுத்தல்கள், விநியோகங்கள் மற்றும் நிதி சரிபார்ப்புகளின் காலவரிசைப் பதிவு.',
        )}
      />
      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy-900">
          <History className="h-4 w-4 text-forest-800" />
          {tr('Activity Timeline', 'செயல்பாட்டு காலவரிசை')} ({myAudit.length})
        </div>
        <div className="divide-y divide-[#F1F5F3]">
          {myAudit.map((rec) => (
            <div key={rec.id} className="flex flex-wrap justify-between gap-2 py-3 text-xs">
              <div>
                <StatusBadge
                  status="PENDING"
                  label={formatEnumLabel(rec.actionType)}
                  className="mr-2"
                />
                <span className="text-[#46524E]">{rec.summary}</span>
              </div>
              <span className="text-[#7E8985]">{formatDateTime(rec.actionTime)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
