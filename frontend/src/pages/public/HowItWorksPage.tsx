import React from 'react';
import { Building2, ClipboardCheck, ShieldCheck, Users } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const HowItWorksPage: React.FC = () => {
  const { tr } = useLanguage();

  const sections = [
    {
      icon: ShieldCheck,
      title: tr('1. Organisation Verification Workflow', '1. நிறுவன Verification செயல்முறை'),
      steps: [
        tr(
          'Provider or Trust/NGO registers one organisation and one primary user account (PENDING status).',
          'Provider அல்லது Trust / NGO நிறுவனக் கணக்கு மற்றும் முதன்மை பயனர் கணக்கைப் பதிவு செய்கிறது (PENDING நிலை).',
        ),
        tr(
          'Organisation uploads relevant verification documents (e.g., Registration Certificate, Trust Deed, or FSSAI where food is offered) and clicks "Submit for Review".',
          'தேவையான ஆவணங்களை (Registration Certificate, Trust Deed, அல்லது உணவு வழங்கினால் FSSAI) upload செய்து "Submit for Review" அழுத்தவும்.',
        ),
        tr(
          'Only submitted applications appear in the Admin pending queue. Admin previews documents privately and Approves or Rejects with a recorded reason.',
          'சமர்ப்பிக்கப்பட்ட விண்ணப்பங்கள் மட்டுமே Admin வரிசையில் தெரியும். Admin ஆவணங்களைச் சரிபார்த்து அனுமதிப்பார் அல்லது காரணம் கூறி நிராகரிப்பார்.',
        ),
        tr(
          'Rejected organisations can log in, correct profile details, upload updated documents, and resubmit while keeping prior review history intact.',
          'நிராகரிக்கப்பட்ட நிறுவனங்கள் Login செய்து விவரங்களையும் ஆவணங்களையும் சரிசெய்து மீண்டும் சமர்ப்பிக்கலாம்.',
        ),
      ],
    },
    {
      icon: Building2,
      title: tr('2. Provider Donation Workflow', '2. Provider நன்கொடை செயல்முறை'),
      steps: [
        tr(
          'Approved + Active providers publish Surplus Food, Planned Food, or Goods listings with servings or item units and safety deadlines.',
          'Approved + Active நிலை பெற்ற Providers உபரி உணவு, திட்டமிட்ட உணவு அல்லது பொருட்களை அளவு மற்றும் காலாவதி நேரத்துடன் பதிவிடலாம்.',
        ),
        tr(
          'Providers can browse NGO requirements and submit an offer response linked directly to that requirement.',
          'NGO தேவைகளைப் பார்த்து நேரடியாகப் பதில் நன்கொடை வழங்கலாம்.',
        ),
        tr(
          'For NGO-initiated requests on a provider listing, the provider can Accept, Reject, or Propose a Revised Quantity (REVISION_PROPOSED).',
          'NGO அனுப்பிய கோரிக்கைகளை Provider ஏற்கலாம், நிராகரிக்கலாம் அல்லது புதிய அளவைப் பரிந்துரைக்கலாம்.',
        ),
        tr(
          'Providers create delivery handover batches (sent quantity cannot exceed agreed allocation) and deliver directly to the NGO, or log external direct money contributions.',
          'ஒப்புக்கொள்ளப்பட்ட அளவுக்குள் ஒப்படைப்பு விவரங்களை உருவாக்கி நேரடியாக NGO-க்கு வழங்கலாம்; அல்லது பண உதவியைப் பதிவிடலாம்.',
        ),
      ],
    },
    {
      icon: Users,
      title: tr('3. NGO Requirement & Receipt Workflow', '3. NGO தேவை & பெறுதல் செயல்முறை'),
      steps: [
        tr(
          'Approved + Active NGOs publish dated Food and Goods requirements and view available provider listings.',
          'Approved + Active NGOs உணவு & பொருள் தேவைகளைப் பதிவிடலாம் மற்றும் கிடைக்கும் நன்கொடைகளைப் பார்க்கலாம்.',
        ),
        tr(
          'NGOs request available offers or decide on provider responses / provider-proposed revised quantities.',
          'கிடைக்கும் நன்கொடைகளைக் கோரலாம் அல்லது Provider வழங்கிய அளவுகளை ஏற்கலாம்.',
        ),
        tr(
          'For each handover batch marked by the provider, the NGO confirms actual quantity received (received <= sent), condition, and any discrepancy.',
          'Provider அனுப்பிய ஒவ்வொரு தொகுப்பிலும் உண்மையில் பெறப்பட்ட அளவு மற்றும் நிலையை NGO உறுதி செய்ய வேண்டும்.',
        ),
        tr(
          'NGOs maintain official contact/donation instructions and Confirm, Update, or Dispute donor-reported direct money contributions.',
          'Trust-ன் Bank / UPI விவரங்களைப் பராமரித்து Donor அறிவித்த பண நன்கொடையை உறுதி செய்யலாம்.',
        ),
      ],
    },
    {
      icon: ClipboardCheck,
      title: tr('4. Distribution & Monitoring', '4. விநியோகம் & கண்காணிப்பு'),
      steps: [
        tr(
          'NGOs record beneficiary distribution entries linked directly to confirmed handover receipts (distributed <= received).',
          'உறுதி செய்யப்பட்ட ஒப்படைப்புகளின் அடிப்படையில் பயனாளிகளுக்கு வழங்கப்பட்ட விவரங்களை NGOs பதிவு செய்யலாம்.',
        ),
        tr(
          'Platform monitoring summarises confirmed Food and Goods handover receipts alongside external contribution records.',
          'உறுதி செய்யப்பட்ட உணவு, பொருள் மற்றும் பணப் பதிவுகள் தளக் கண்காணிப்பில் தொகுக்கப்படும்.',
        ),
        tr(
          'Admin and Manager / Owner view platform summaries, trends, and audit trails distinguishing donor-reported vs. NGO-confirmed money.',
          'Admin மற்றும் Manager / Owner தள அறிக்கைகள் மற்றும் Audit பதிவுகளைப் பார்வையிடலாம்.',
        ),
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-3xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          {tr('Platform Architecture & Workflows', 'தள கட்டமைப்பு & செயல்முறைகள்')}
        </span>
        <h1 className="mt-2 text-3xl font-bold text-navy-900">
          {tr('How Pagirvu Works', 'Pagirvu எப்படி செயல்படுகிறது')}
        </h1>
        <p className="mt-2 text-sm text-[#64716D] sm:text-base">
          {tr(
            'Step-by-step operating workflows across all four user personas and all five development phases.',
            'நான்கு பயனர் நிலைகளுக்கும் உள்ள படிப்படியான செயல்முறைகள்.',
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {sections.map((section) => {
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
    </div>
  );
};
