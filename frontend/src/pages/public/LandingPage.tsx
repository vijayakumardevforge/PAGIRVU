import React from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  Coins,
  HeartHandshake,
  Package,
  Truck,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';

export const LandingPage: React.FC = () => {
  const { publicSummary, currentUser, onboardingInProgress } = useDemoApp();
  const { tr } = useLanguage();
  const resumeRegistration = !currentUser && onboardingInProgress;

  const approvedOrgsCount =
    publicSummary.verifiedProvidersCount + publicSummary.verifiedNgosCount;
  const totalFoodUnits = publicSummary.totalFoodServingsShared;
  const totalGoodsUnits = publicSummary.totalGoodsUnitsDonated;
  const confirmedMoney = publicSummary.confirmedMoneyTotal;

  const steps = [
    {
      step: '01',
      icon: Building2,
      title: tr('Register & Verify', 'பதிவு & Verification'),
      text: tr(
        'Providers and NGOs register, upload supporting documents, and submit for Admin verification.',
        'Providers மற்றும் NGOs பதிவு செய்து, ஆதார ஆவணங்களை upload செய்து Admin verification-க்கு அனுப்பலாம்.',
      ),
    },
    {
      step: '02',
      icon: HeartHandshake,
      title: tr('Match Offers & Needs', 'வழங்கல் & தேவை இணைப்பு'),
      text: tr(
        'Providers publish offers or respond to NGO requirements; NGOs request listings with revision support.',
        'Providers நன்கொடைகளைப் பதிவிடலாம் அல்லது NGO தேவைகளுக்கு பதிலளிக்கலாம்; NGOs தேவையான அளவைக் கோரலாம்.',
      ),
    },
    {
      step: '03',
      icon: Truck,
      title: tr('Direct Batch Handover', 'நேரடி ஒப்படைப்பு'),
      text: tr(
        'Providers deliver directly to NGOs in one or more tracked batches; NGOs confirm actual quantity received.',
        'Providers நேரடியாக NGOs-க்கு வழங்குவார்கள்; NGOs உண்மையில் பெற்ற அளவை உறுதி செய்வார்கள்.',
      ),
    },
    {
      step: '04',
      icon: ClipboardCheck,
      title: tr('Distribute & Monitor', 'விநியோகம் & கண்காணிப்பு'),
      text: tr(
        'NGOs record beneficiary distribution within received totals; Admins and Managers view reports & audits.',
        'NGOs பயனாளிகளுக்கு வழங்கிய விவரங்களைப் பதிவு செய்யலாம்; Admins மற்றும் Managers அறிக்கைகளைக் கண்காணிக்கலாம்.',
      ),
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E5E9E6] bg-gradient-to-b from-white via-[#FAFDF9] to-[#F2F7F2]">
        {/* Subtle brand corner leaf accent matching internal workspace */}
        <img
          src={PAGIRVU_IMAGES.cornerLeaf}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pg-protected-media absolute right-0 top-0 z-0 w-[260px] sm:w-[360px] lg:w-[440px] max-w-full h-auto object-contain object-right-top opacity-75"
        />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-16">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.11em] text-[#126B43]">
              <span className="h-[2px] w-6 bg-[#126B43]" aria-hidden="true" />
              <span>
                {tr(
                  'Tamil Nadu Food & Resource Exchange',
                  'தமிழ்நாடு உணவு & பொருள் நன்கொடை தளம்',
                )}
              </span>
            </div>
            <h1 className="mt-3.5 text-3xl font-bold tracking-tight text-[#182329] sm:text-4xl lg:text-[42px] lg:leading-[1.13]">
              {tr(
                'Share surplus meals and essentials directly with local NGOs.',
                'மீதமுள்ள உணவு மற்றும் அத்தியாவசியப் பொருட்களை உள்ளூர் Trust / NGOs-க்கு நேரடியாகப் பகிருங்கள்.',
              )}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#576561]">
              {tr(
                'When a corporate kitchen, hotel, or event caterer ends service with untouched food or useful supplies, Pagirvu connects you straight to nearby vetted trusts—logging each dispatch batch and confirmation receipt without middlemen.',
                'நிறுவன உணவுக்கூடம், ஹோட்டல் அல்லது நிகழ்வுகளில் மீதமாகும் தரமான உணவு மற்றும் பயனுள்ள பொருட்களை இடைத்தரகர்கள் இன்றி அருகிலுள்ள சரிபார்க்கப்பட்ட Trust / NGOs உடன் Pagirvu நேரடியாக இணைக்கிறது.',
              )}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/register" className="pg-hero-cta">
                <span>
                  {resumeRegistration
                    ? tr('Continue Registration', 'பதிவைத் தொடரவும்')
                    : tr('Register Organisation', 'நிறுவனம் பதிவு செய்க')}
                </span>
                <span className="pg-cta-arrow">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
              {!resumeRegistration && (
                <Link to="/login" className="pg-hero-link">
                  {tr('Portal Sign In', 'Portal Login')}
                </Link>
              )}
              <Link
                to="/how-it-works"
                className="px-1.5 text-sm font-medium text-[#126B43] hover:text-[#073B35] underline underline-offset-4"
              >
                {tr('See Workflow', 'செயல்முறை பார்க்க')}
              </Link>
            </div>
            <div className="mt-7 grid grid-cols-1 gap-3 border-t border-[#DCE3DD] pt-4 text-xs sm:grid-cols-3">
              <div>
                <p className="font-semibold text-[#182329]">
                  {tr('Organisations Only', 'நிறுவனங்கள் மட்டும்')}
                </p>
                <p className="mt-0.5 text-[#64716D]">
                  {tr('Verified donors & trusts', 'சரிபார்க்கப்பட்ட Donors & Trusts')}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#182329]">
                  {tr('Direct Handover', 'நேரடி ஒப்படைப்பு')}
                </p>
                <p className="mt-0.5 text-[#64716D]">
                  {tr('Straight to NGO site', 'நேரடியாக NGO இடத்திற்கு')}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#182329]">
                  {tr('No Wallets or Fees', 'கட்டணம் இல்லை')}
                </p>
                <p className="mt-0.5 text-[#64716D]">
                  {tr('Zero payment intermediaries', 'இடைத்தரகர்கள் இல்லை')}
                </p>
              </div>
            </div>
          </div>

          <div
            className="relative select-none lg:col-span-7"
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 inset-y-4 rounded-full bg-[#DDF3D7]/45 blur-3xl"
            />
            <img
              src={PAGIRVU_IMAGES.hero}
              alt="Hands holding a heart donation box connecting community food and resource sharing"
              draggable={false}
              className="pg-protected-media relative z-10 mx-auto h-auto w-full object-contain drop-shadow-[0_10px_24px_rgba(7,59,53,0.07)]"
            />
            <div className="relative z-10 mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-[#64716D]">
              <span>{tr('Direct provider-to-trust handovers', 'Provider முதல் Trust வரை நேரடி ஒப்படைப்பு')}</span>
              <span aria-hidden="true">•</span>
              <span className="font-semibold text-[#073B35]">
                {tr('Batch & receipt logs without middlemen', 'இடைத்தரகரின்றி முழு ஒப்படைப்பு பதிவுகள்')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Illustrative Stats Banner */}
      <section className="border-b border-[#174E43] bg-[#073B35] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#9EE0A8]">
              {tr('Platform Activity Snapshot', 'தள செயல்பாட்டு சுருக்கம்')}
            </h2>
            <span className="rounded-full border border-[#174E43] bg-[#0B4A42] px-3 py-0.5 text-[11px] text-[#D8E5DF]">
              {tr('Live Platform Coordination Summary', 'நேரடி ஒருங்கிணைப்பு விவரம்')}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            <div className="rounded-xl border border-[#174E43] bg-[#0B4A42]/60 p-4">
              <p className="text-2xl font-bold text-white tabular-nums">{approvedOrgsCount}</p>
              <p className="mt-1 text-xs text-[#D8E5DF]">
                {tr('Verified Providers & NGOs', 'சரிபார்க்கப்பட்ட Providers & NGOs')}
              </p>
            </div>
            <div className="rounded-xl border border-[#174E43] bg-[#0B4A42]/60 p-4">
              <p className="text-2xl font-bold text-[#9EE0A8] tabular-nums">{totalFoodUnits}</p>
              <p className="mt-1 text-xs text-[#D8E5DF]">
                {tr('Food Portions & Packs Listed', 'பதிவிடப்பட்ட உணவுப் பொட்டலங்கள்')}
              </p>
            </div>
            <div className="rounded-xl border border-[#174E43] bg-[#0B4A42]/60 p-4">
              <p className="text-2xl font-bold text-[#FCD34D] tabular-nums">{totalGoodsUnits}</p>
              <p className="mt-1 text-xs text-[#D8E5DF]">
                {tr('Essential Goods Units Offered', 'வழங்கப்பட்ட அத்தியாவசியப் பொருட்கள்')}
              </p>
            </div>
            <div className="rounded-xl border border-[#174E43] bg-[#0B4A42]/60 p-4">
              <p className="text-2xl font-bold text-[#93C5FD] tabular-nums">
                ₹{confirmedMoney.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-[#D8E5DF]">
                {tr('NGO-Confirmed Direct Contributions', 'NGO உறுதி செய்த பண நன்கொடை')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Donation Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            {tr('Three Structured Donation Categories', 'மூன்று வகையான நன்கொடை சேவைகள்')}
          </h2>
          <p className="mt-2 text-sm text-[#64716D] sm:text-base">
            {tr(
              'Every category follows clear accountability rules from listing and requirement matching to confirmation and reporting.',
              'பதிவிடுவது முதல் தேவை பொருத்தம், ஒப்படைப்பு மற்றும் உறுதிப்படுத்தல் வரை அனைத்தும் தெளிவாகப் பதிவு செய்யப்படும்.',
            )}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
          >
            <img
              src={PAGIRVU_IMAGES.food}
              alt="Prepared stainless steel Indian meal thali with rice, curry, and salad"
              draggable={false}
              className="pg-protected-media h-44 w-full object-cover"
            />
            <div className="p-5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#DFF2E3] text-[#176B3C]">
                <Utensils className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-navy-900">
                {tr('1. Food (Surplus & Planned)', '1. உணவு (உபரி & திட்டமிட்ட உணவு)')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64716D]">
                {tr(
                  'Supports unserved surplus meals from cafeterias and events, plus meals intentionally planned for verified NGOs, capturing preparation and last-consumption deadlines.',
                  'உணவகங்கள், நிகழ்வுகளில் மீதமான உணவு மற்றும் NGOs-க்காகத் திட்டமிட்ட உணவுகளை தயாரிப்பு மற்றும் காலாவதி நேரத்துடன் பதிவிடலாம்.',
                )}
              </p>
            </div>
          </div>

          <div
            className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
          >
            <img
              src={PAGIRVU_IMAGES.goods}
              alt="Stacked notebooks and stationery supplies prepared for donation"
              draggable={false}
              className="pg-protected-media h-44 w-full object-cover"
            />
            <div className="p-5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF0D2] text-[#94600A]">
                <Package className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-navy-900">
                {tr('2. Goods & Gifts', '2. பொருட்கள் & அத்தியாவசியங்கள்')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64716D]">
                {tr(
                  'Organisations donate clothes, blankets, books, stationery, toys, and household essentials with item condition, controlled units, and NGO condition confirmation.',
                  'ஆடைகள், போர்வைகள், புத்தகங்கள், எழுதுபொருட்கள் போன்றவற்றை அவற்றின் நிலை மற்றும் அளவு விவரங்களுடன் வழங்கலாம்.',
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div>
              <div className="flex h-44 flex-col justify-center rounded-lg border border-[#C8DFF5] bg-[#E3EFFB]/50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#285D99]">
                  {tr('Direct External Payment Record Only', 'நேரடி வெளிப்புறப் பணப் பதிவு மட்டும்')}
                </p>
                <p className="mt-2 text-sm font-medium text-navy-900">
                  {tr(
                    'Donor contacts and pays the verified NGO directly outside Pagirvu.',
                    'Donor நேரடியாக Verified NGO-வைத் தொடர்பு கொண்டு Pagirvu-க்கு வெளியே பணம் செலுத்துவார்.',
                  )}
                </p>
                <p className="mt-2 text-xs text-[#64716D]">
                  {tr(
                    'No payment gateway • No wallet • No escrow • No card/UPI PIN storage',
                    'Payment gateway இல்லை • Wallet இல்லை • Card / UPI PIN சேமிப்பு இல்லை',
                  )}
                </p>
              </div>
              <div className="mt-5 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#E3EFFB] text-[#285D99]">
                <Coins className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-navy-900">
                {tr('3. Direct Money Tracking', '3. நேரடி பண உதவிப் பதிவு')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64716D]">
                {tr(
                  'Verified NGOs share official contact and donation instructions. Donors log reported amounts, and NGOs independently confirm, update, or dispute them.',
                  'Verified NGOs அதிகாரப்பூர்வ Bank / UPI விவரங்களைப் பகிரும். Donors அனுப்பிய தொகையைப் பதிவிட, NGO அதை உறுதி செய்யும்.',
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How Pagirvu Works */}
      <section className="border-y border-[#E5E9E6] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">
              {tr('How Pagirvu Works', 'Pagirvu எப்படி செயல்படுகிறது')}
            </h2>
            <p className="mt-2 text-sm text-[#64716D]">
              {tr(
                'A straightforward four-step process from listing to verified delivery.',
                'பதிவு முதல் சரிபார்க்கப்பட்ட விநியோகம் வரை எளிய நான்கு படி செயல்முறை.',
              )}
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6]/70 p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-700">
                      {tr(`STEP ${item.step}`, `படி ${item.step}`)}
                    </span>
                    <Icon className="h-5 w-5 text-forest-800" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-navy-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64716D]">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Provider vs NGO Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
              {tr('For Donor / Provider Organisations', 'Donors / Provider நிறுவனங்களுக்கு')}
            </span>
            <h3 className="mt-2 text-xl font-bold text-navy-900">
              {tr(
                'Zero-Waste Coordination with Verified Trusts',
                'சரிபார்க்கப்பட்ட Trusts உடன் வீணாகாத பகிர்வு',
              )}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#64716D]">
              <li>
                •{' '}
                {tr(
                  'Publish Surplus Food, Planned Food, and Essential Goods from one organisation profile.',
                  'ஒரே கணக்கிலிருந்து உபரி உணவு, திட்டமிட்ட உணவு மற்றும் பொருட்களைப் பதிவிடலாம்.',
                )}
              </li>
              <li>
                •{' '}
                {tr(
                  'Respond directly to verified NGO requirements or allocate one offer across multiple NGOs.',
                  'NGO தேவைகளுக்கு நேரடியாகப் பதிலளிக்கலாம் அல்லது பல NGOs-க்குப் பகிர்ந்து வழங்கலாம்.',
                )}
              </li>
              <li>
                •{' '}
                {tr(
                  'Propose revised quantities transparently before locking accepted allocations.',
                  'ஒப்புக்கொள்ளும் முன் அளவு மாற்றங்களை வெளிப்படையாகத் தெரிவிக்கலாம்.',
                )}
              </li>
              <li>
                •{' '}
                {tr(
                  'Track physical delivery batches, NGO receipt confirmations, and external money logs.',
                  'ஒப்படைப்பு நிலை, NGO உறுதிப்படுத்தல் மற்றும் பணப் பதிவுகளைப் பார்க்கலாம்.',
                )}
              </li>
            </ul>
          </div>
          <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              {tr('For Trusts & NGOs', 'Trusts & NGOs அமைப்புகளுக்கு')}
            </span>
            <h3 className="mt-2 text-xl font-bold text-navy-900">
              {tr(
                'Reliable Resource Discovery & Receipt Accountability',
                'நம்பகமான வளத் தேடல் & பொறுப்புணர்வுப் பதிவு',
              )}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#64716D]">
              <li>
                •{' '}
                {tr(
                  'Publish dated meal and essential goods requirements visible to verified providers.',
                  'தேதி வாரியான உணவு & பொருள் தேவைகளை Verified Providers-க்குத் தெரியப்படுத்தலாம்.',
                )}
              </li>
              <li>
                •{' '}
                {tr(
                  'Browse real-time remaining quantities with servings and item units.',
                  'தற்போது மீதமுள்ள உணவு மற்றும் பொருள் அளவுகளை உடனுக்குடன் பார்க்கலாம்.',
                )}
              </li>
              <li>
                •{' '}
                {tr(
                  'Confirm actual quantities received per delivery batch and flag partial receipts.',
                  'பெறப்பட்ட உண்மையான அளவை உறுதி செய்து, குறைபாடுகள் இருந்தால் குறிக்கலாம்.',
                )}
              </li>
              <li>
                •{' '}
                {tr(
                  'Record beneficiary distributions strictly grounded in confirmed receipts.',
                  'பெற்ற பொருட்களின் அடிப்படையில் பயனாளி விநியோகத்தைப் பதிவு செய்யலாம்.',
                )}
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
