import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const PolicyPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-8 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-50 text-forest-800">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">
              {tr(
                'Pagirvu Safety, Privacy & Operating Policy',
                'Pagirvu பாதுகாப்பு, தனியுரிமை & செயல்பாட்டுக் கொள்கை',
              )}
            </h1>
            <p className="text-xs text-[#64716D]">
              {tr('Version 1.1 Baseline Policy Summary', 'பதிப்பு 1.1 கொள்கை சுருக்கம்')}
            </p>
          </div>
        </div>

        <section className="space-y-2 text-sm text-[#64716D]">
          <h2 className="text-base font-semibold text-navy-900">
            {tr('1. Food Safety & Handling', '1. உணவு பாதுகாப்பு & கையாளுதல்')}
          </h2>
          <p>
            {tr(
              'Only prepared, unserved food suitable for human consumption may be listed. Providers retain full legal and operational responsibility for food preparation, hygienic packing, storage temperature, transport, and last-consumption deadlines. Pagirvu does not prepare, inspect, store, or transport food.',
              'சமைக்கப்பட்ட, பரிமாறப்படாத, உண்பதற்கு ஏற்ற உணவு மட்டுமே பதிவிடப்பட வேண்டும். உணவின் தரம், சுகாதாரம் மற்றும் காலாவதி நேரத்திற்கு Provider முழுப் பொறுப்பேற்பார்.',
            )}
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#64716D]">
          <h2 className="text-base font-semibold text-navy-900">
            {tr('2. Direct Money Contribution Policy', '2. நேரடி பண நன்கொடைக் கொள்கை')}
          </h2>
          <p>
            {tr(
              'Pagirvu never collects, holds, transfers, or processes donated money and never requests or stores bank passwords, card numbers, or UPI PINs. Donors pay verified NGOs directly outside the application; Pagirvu stores only the donor-reported amount and NGO confirmation or dispute status.',
              'Pagirvu எந்தவொரு பணத்தையும் சேகரிக்கவோ, கையாளவோ அல்லது Bank Password / Card / UPI PIN தகவல்களைச் சேமிக்கவோ செய்யாது. Donor நேரடியாக NGO-க்குச் செலுத்தும் தொகையின் பதிவை மட்டுமே தளம் பராமரிக்கும்.',
            )}
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#64716D]">
          <h2 className="text-base font-semibold text-navy-900">
            {tr('3. Privacy of Verification Documents', '3. Verification ஆவணங்களின் தனியுரிமை')}
          </h2>
          <p>
            {tr(
              'Uploaded registration certificates, Trust deeds, and FSSAI documents are treated as private records accessible strictly to the owning organisation and authorised Admin reviewers. Manager / Owner accounts cannot view or download private verification files.',
              'பதிவேற்றப்பட்ட Registration சான்றிதழ்கள், Trust ஆவணங்கள் மற்றும் FSSAI கோப்புகள் நிறுவனம் மற்றும் அங்கீகரிக்கப்பட்ட Admin-க்கு மட்டுமே தெரியும். Manager / Owner கணக்குகள் இந்தத் தனிப்பட்ட ஆவணங்களைப் பார்க்க முடியாது.',
            )}
          </p>
        </section>
      </div>
    </div>
  );
};
