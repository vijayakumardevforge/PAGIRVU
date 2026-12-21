import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const HelpFaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const { tr } = useLanguage();

  const faqs = [
    {
      q: tr(
        'Who can register on Pagirvu? Are individual donor accounts supported?',
        'Pagirvu-ல் யார் பதிவு செய்யலாம்? தனிநபர் நிகழ்வுகளுக்கு அனுமதி உண்டா?',
      ),
      a: tr(
        'Pagirvu is strictly organisation-based in the initial version. Verified companies, cafeterias, hotels, restaurants, event caterers (Donor / Provider) and charitable trusts/NGOs (Trust / NGO) can register. Individual donor accounts and delivery-partner accounts are not included.',
        'நிறுவனங்கள், உணவகங்கள், ஹோட்டல்கள், Event Organisers (Donor / Provider) மற்றும் Charitable Trusts / NGOs (Trust / NGO) பதிவு செய்யலாம். Delivery-partner கணக்குகள் இதில் கிடையாது.',
      ),
    },
    {
      q: tr(
        'How does organisation verification and resubmission work?',
        'நிறுவன Verification மற்றும் மறு சமர்ப்பிப்பு எப்படி செயல்படுகிறது?',
      ),
      a: tr(
        'After registering, an organisation starts in PENDING status and can upload relevant supporting documents (e.g., Registration Certificate, Trust Deed, or FSSAI where food is offered) and click "Submit for Review". Only submitted applications appear in the Admin queue. If rejected, the organisation sees the reason, fixes details/documents, and resubmits.',
        'பதிவு செய்தவுடன் நிறுவனம் PENDING நிலையில் இருக்கும். ஆதார ஆவணங்களை upload செய்து "Submit for Review" அழுத்தினால் மட்டுமே Admin வரிசையில் தெரியும். நிராகரிக்கப்பட்டால் காரணத்தைப் பார்த்து சரிசெய்து மீண்டும் சமர்ப்பிக்கலாம்.',
      ),
    },
    {
      q: tr(
        'What happens if an Approved organisation updates its sensitive profile details?',
        'Approved நிறுவனம் முக்கிய Profile விவரங்களை மாற்றினால் என்ன ஆகும்?',
      ),
      a: tr(
        'Updating ordinary contact fields (like contact phone or contact email) keeps APPROVED status and is logged in the audit trail. Updating sensitive details (legal name, registration number, address, donation capabilities, or uploading new verification documents) triggers PENDING re-verification.',
        'Phone அல்லது Email போன்ற சாதாரண விவரங்களை மாற்றினால் APPROVED நிலை தொடரும். நிறுவனப் பெயர், Registration எண், முகவரி அல்லது புதிய ஆவணங்களை மாற்றினால் மீண்டும் Admin PENDING மறுசரிபார்ப்புக்குச் செல்லும்.',
      ),
    },
    {
      q: tr(
        'Does Pagirvu transport food/goods or handle money?',
        'Pagirvu உணவு/பொருட்களை எடுத்துச் செல்லுமா அல்லது பணத்தைப் பெறுமா?',
      ),
      a: tr(
        'No. Accepted food and goods are delivered directly by the provider to the NGO. Money donations happen directly between the donor and the NGO outside Pagirvu; the platform only tracks donor-reported amounts and NGO confirmation or dispute status.',
        'இல்லை. உணவு மற்றும் பொருட்கள் Provider மூலம் நேரடியாக NGO-க்கு வழங்கப்படும். பண நன்கொடை Pagirvu-க்கு வெளியே Donor–NGO இடையே நேரடியாக நடைபெறும்; தளம் பதிவுகளை மட்டும் கண்காணிக்கும்.',
      ),
    },
    {
      q: tr(
        'How do partial receipts and distribution quantity caps work?',
        'பகுதி ஒப்படைப்பு (Partial Receipt) மற்றும் விநியோக வரம்புகள் எப்படி செயல்படுகின்றன?',
      ),
      a: tr(
        'Providers create delivery batches up to the agreed request quantity. NGOs confirm the actual quantity received (which cannot exceed quantity sent, and any partial receipt is flagged). Beneficiary distribution records cannot exceed the quantity actually confirmed received.',
        'ஒப்புக்கொள்ளப்பட்ட அளவுக்குள் Provider ஒப்படைப்பார். NGO உண்மையில் பெற்ற அளவை உறுதி செய்யும்; பெற்ற அளவுக்கு மிகாமல் மட்டுமே பயனாளி விநியோகத்தைப் பதிவு செய்ய முடியும்.',
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          {tr('Help & FAQ', 'உதவி & FAQ')}
        </span>
        <h1 className="mt-2 text-3xl font-bold text-navy-900">
          {tr('Frequently Asked Questions', 'அடிக்கடி கேட்கப்படும் கேள்விகள்')}
        </h1>
        <p className="mt-2 text-sm text-[#64716D]">
          {tr(
            'Guidance on registration, verification documents, food safety rules, handovers, and external money tracking.',
            'பதிவு, Verification ஆவணங்கள், உணவுப் பாதுகாப்பு, ஒப்படைப்பு மற்றும் பண நன்கொடை குறித்த வழிகாட்டுதல்கள்.',
          )}
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <span className="text-sm font-semibold text-navy-900">{item.q}</span>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-[#64716D]" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#64716D]" />
                )}
              </button>
              {isOpen && (
                <div className="border-t border-[#F1F5F3] bg-[#F7F8F6]/70 px-5 py-4 text-sm leading-relaxed text-[#64716D]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
