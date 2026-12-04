import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const FAQS = [
  {
    q: 'Who can register on Pagirvu? Are individual donor accounts supported?',
    a: 'Pagirvu is strictly organisation-based in the initial version. Verified companies, cafeterias, hotels, restaurants, event caterers (Donor / Provider) and charitable trusts/NGOs (Trust / NGO) can register. Individual donor accounts and delivery-partner accounts are not included.',
  },
  {
    q: 'How does organisation verification and resubmission work?',
    a: 'After registering, an organisation starts in PENDING status and can upload relevant supporting documents (e.g., Registration Certificate, Trust Deed, or FSSAI where food is offered) and click "Submit for Review". Only submitted applications appear in the Admin queue. If rejected, the organisation sees the reason, fixes details/documents, and resubmits.',
  },
  {
    q: 'What happens if an Approved organisation updates its sensitive profile details?',
    a: 'Updating ordinary contact fields (like contact phone or contact email) keeps APPROVED status and is logged in the audit trail. Updating sensitive details (legal name, registration number, address, donation capabilities, or uploading new verification documents) triggers PENDING re-verification.',
  },
  {
    q: 'Does Pagirvu transport food/goods or handle money?',
    a: 'No. Accepted food and goods are delivered directly by the provider to the NGO. Money donations happen directly between the donor and the NGO outside Pagirvu; the platform only tracks donor-reported amounts and NGO confirmation or dispute status.',
  },
  {
    q: 'How do partial receipts and distribution quantity caps work?',
    a: 'Providers create delivery batches up to the agreed request quantity. NGOs confirm the actual quantity received (which cannot exceed quantity sent, and any partial receipt is flagged). In Phase 5, beneficiary distribution records cannot exceed the quantity actually confirmed received.',
  },
];

export const HelpFaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          Help &amp; FAQ
        </span>
        <h1 className="mt-2 text-3xl font-bold text-navy-900">Frequently Asked Questions</h1>
        <p className="mt-2 text-sm text-[#64716D]">
          Guidance on registration, verification documents, food safety rules, handovers, and
          external money tracking.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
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
