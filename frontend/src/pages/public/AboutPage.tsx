import React from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

export const AboutPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-8 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          {tr('About Pagirvu', 'Pagirvu பற்றி')}
        </span>
        <h1 className="mt-2 text-3xl font-bold text-navy-900">
          {tr(
            'Pagirvu – Food and Essential Resource Donation Management Platform',
            'Pagirvu – உணவு மற்றும் அத்தியாவசியப் பொருட்கள் நன்கொடை மேலாண்மை தளம்',
          )}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#64716D] sm:text-base">
          {tr(
            'Pagirvu is an organisation-based web platform connecting approved food and resource providers—including corporate cafeterias, hotels, restaurants, event caterers, and goods donors—with verified charitable trusts and non-governmental organisations (NGOs).',
            'Pagirvu என்பது நிறுவனங்கள், ஹோட்டல்கள், உணவகங்கள், நிகழ்வு ஏற்பாட்டாளர்கள் மற்றும் பொருள் நன்கொடையாளர்களை (Providers) சரிபார்க்கப்பட்ட Charitable Trusts மற்றும் NGOs உடன் நேரடியாக இணைக்கும் தளமாகும்.',
          )}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-5">
            <h2 className="text-base font-semibold text-navy-900">
              {tr('Problem Statement', 'தீர்க்கப்படும் சிக்கல்')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64716D]">
              {tr(
                'Organisations with unserved prepared food or useful non-food essentials often do not know which nearby NGOs need resources, while trusts lack structured visibility into available donations. Informal phone coordination makes acceptance, direct delivery handover, partial receipt, and confirmation hard to track.',
                'பரிமாறப்படாத தரமான உணவு அல்லது பயனுள்ள பொருட்கள் உள்ள நிறுவனங்களுக்கு அருகிலுள்ள எந்த NGO-க்குத் தேவை உள்ளது என்பது தெரியாமல் போகிறது. தொலைபேசி மூலம் ஒருங்கிணைக்கும்போது ஒப்படைப்பு மற்றும் உறுதிப்படுத்தலைக் கண்காணிப்பது கடினமாக உள்ளது.',
              )}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-5">
            <h2 className="text-base font-semibold text-navy-900">
              {tr('Platform Objectives', 'தளத்தின் நோக்கங்கள்')}
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm text-[#64716D]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                {tr('Connect approved providers with verified trusts and NGOs.', 'அனுமதிக்கப்பட்ட Providers மற்றும் Verified Trusts / NGOs-ஐ இணைத்தல்.')}
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                {tr('Support Surplus Food, Planned Food, and Essential Goods workflows.', 'உபரி உணவு, திட்டமிட்ட உணவு மற்றும் பொருள் நன்கொடைகளை நிர்வகித்தல்.')}
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                {tr('Record and confirm direct external money contributions without handling funds.', 'பணம் கையாளாமல் நேரடி பண நன்கொடைப் பதிவுகளை உறுதி செய்தல்.')}
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                {tr('Maintain auditable handovers, receipt confirmations, distributions, and reports.', 'ஒப்படைப்பு, பெறுதல் உறுதி மற்றும் விநியோகப் பதிவுகளைப் பராமரித்தல்.')}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="text-sm text-amber-950">
              <strong>{tr('Explicit Scope Boundaries:', 'தெளிவான செயல்பாட்டு எல்லைகள்:')}</strong>{' '}
              {tr(
                'Pagirvu does not include individual donor accounts, delivery-partner logistics, food inspection/warehousing, uncooked groceries, or payment gateways/wallets. Food and goods are delivered directly by the provider to the NGO, and money contributions occur externally between donor and NGO.',
                'Pagirvu-ல் Delivery partner சேவை, உணவு சேமிப்பு கிடங்கு அல்லது Payment gateway / Wallet கிடையாது. உணவு மற்றும் பொருட்கள் Provider மூலம் நேரடியாக NGO-க்கு வழங்கப்படும்; பண நன்கொடை Donor–NGO இடையே நேரடியாக நடைபெறும்.',
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/how-it-works"
            className="rounded-lg bg-[#126B43] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0E5837]"
          >
            {tr('View Detailed Workflows', 'விரிவான செயல்முறைகளைப் பார்க்க')}
          </Link>
          <Link
            to="/login"
            className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2.5 text-sm font-medium text-navy-900 hover:bg-[#F7F8F6]"
          >
            Portal Login
          </Link>
        </div>
      </div>
    </div>
  );
};
