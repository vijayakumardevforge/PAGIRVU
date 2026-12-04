import React from 'react';
import { Building2, ClipboardCheck, ShieldCheck, Truck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

const WORKFLOW_SECTIONS = [
  {
    icon: ShieldCheck,
    title: '1. Admin Verification Workflow (Phase 1)',
    steps: [
      'Provider or Trust/NGO registers one organisation and one primary user account (PENDING status).',
      'Organisation uploads relevant verification documents (e.g., Registration Certificate, Trust Deed, or FSSAI where food is offered) and clicks "Submit for Review".',
      'Only submitted applications appear in the Admin pending queue. Admin previews documents privately and Approves or Rejects with a recorded reason.',
      'Rejected organisations can log in, correct profile details, upload updated documents, and resubmit while keeping prior review history intact.',
    ],
  },
  {
    icon: Building2,
    title: '2. Provider Donation Workflow (Phases 2–4)',
    steps: [
      'Approved + Active providers publish Surplus Food, Planned Food, or Goods listings with controlled units and safety deadlines.',
      'Providers can browse NGO requirements and submit an offer response linked directly to that requirement.',
      'For NGO-initiated requests on a provider listing, the provider can Accept, Reject, or Propose a Revised Quantity (REVISION_PROPOSED).',
      'Providers create delivery handover batches (sent quantity cannot exceed agreed allocation) and deliver directly to the NGO, or log external direct money contributions.',
    ],
  },
  {
    icon: Users,
    title: '3. NGO Requirement & Receipt Workflow (Phases 2–4)',
    steps: [
      'Approved + Active NGOs publish dated Food and Goods requirements and view available provider listings.',
      'NGOs request available offers or decide on provider responses / provider-proposed revised quantities.',
      'For each handover batch marked by the provider, the NGO confirms actual quantity received (received <= sent), condition, and any discrepancy.',
      'NGOs maintain official contact/donation instructions and Confirm, Update, or Dispute donor-reported direct money contributions.',
    ],
  },
  {
    icon: ClipboardCheck,
    title: '4. Distribution & Monitoring Completion (Phase 5)',
    steps: [
      'NGOs record beneficiary distribution entries linked directly to confirmed handover receipts (distributed <= received).',
      'Phase 5 monitoring reuses Phase 2 and Phase 3 handover records without duplicating handover workflows.',
      'Admin and Manager / Owner view platform summaries, trends, and audit trails distinguishing donor-reported vs. NGO-confirmed money.',
    ],
  },
];

export const HowItWorksPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-3xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          Platform Architecture &amp; Workflows
        </span>
        <h1 className="mt-2 text-3xl font-bold text-navy-900">How Pagirvu Works</h1>
        <p className="mt-2 text-sm text-[#64716D] sm:text-base">
          Step-by-step operating workflows across all four user personas and all five development
          phases.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {WORKFLOW_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <div
              key={section.title}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-50 text-forest-800">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-navy-900">{section.title}</h2>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#64716D]">
                {section.steps.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F1F5F3] text-[11px] font-bold text-navy-900">
                      {idx + 1}
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E9E6] bg-navy-900 p-7 text-white">
        <div className="flex items-center gap-3">
          <Truck className="h-6 w-6 text-amber-400" />
          <div>
            <h3 className="text-base font-semibold">Ready to demonstrate the full lifecycle?</h3>
            <p className="text-xs text-[#D8E5DF]">
              Use the Demo Login presets to walk through Provider, NGO, Admin, and Manager views.
            </p>
          </div>
        </div>
        <Link
          to="/login"
          className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-amber-400"
        >
          Launch Demo Access
        </Link>
      </div>
    </div>
  );
};
