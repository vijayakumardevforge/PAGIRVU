import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const PolicyPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-8 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-50 text-forest-800">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">
              Pagirvu Safety, Privacy &amp; Operating Policy
            </h1>
            <p className="text-xs text-[#64716D]">Version 1.1 Baseline Policy Summary</p>
          </div>
        </div>

        <section className="space-y-2 text-sm text-[#64716D]">
          <h2 className="text-base font-semibold text-navy-900">1. Food Safety &amp; Handling</h2>
          <p>
            Only prepared, unserved food suitable for human consumption may be listed. Providers
            retain full legal and operational responsibility for food preparation, hygienic packing,
            storage temperature, transport, and last-consumption deadlines. Pagirvu does not
            prepare, inspect, store, or transport food.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#64716D]">
          <h2 className="text-base font-semibold text-navy-900">
            2. Direct Money Contribution Policy
          </h2>
          <p>
            Pagirvu never collects, holds, transfers, or processes donated money and never requests
            or stores bank passwords, card numbers, or UPI PINs. Donors pay verified NGOs directly
            outside the application; Pagirvu stores only the donor-reported amount and NGO
            confirmation or dispute status.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#64716D]">
          <h2 className="text-base font-semibold text-navy-900">
            3. Privacy of Verification Documents
          </h2>
          <p>
            Uploaded registration certificates, Trust deeds, and FSSAI documents are treated as
            private records accessible strictly to the owning organisation and authorised Admin
            reviewers. Manager / Owner accounts cannot view or download private verification files.
          </p>
        </section>
      </div>
    </div>
  );
};
