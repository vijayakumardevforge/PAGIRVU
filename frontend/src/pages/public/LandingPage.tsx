import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  HeartHandshake,
  Package,
  ShieldCheck,
  Truck,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { useDemoApp } from '../../context/DemoAppContext';

export const LandingPage: React.FC = () => {
  const { state } = useDemoApp();

  const approvedOrgsCount = state.organisations.filter(
    (o) => o.verificationStatus === 'APPROVED',
  ).length;
  const totalFoodUnits = state.foodDonations.reduce((s, f) => s + f.totalQuantity, 0);
  const totalGoodsUnits = state.goodsDonations.reduce((s, g) => s + g.totalQuantity, 0);
  const confirmedMoney = state.moneyDonations
    .filter((m) => m.confirmationStatus === 'CONFIRMED')
    .reduce((s, m) => s + (m.confirmedAmount ?? 0), 0);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#E5E9E6] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-forest-200 bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-900">
              <ShieldCheck className="h-3.5 w-3.5 text-forest-700" />
              Verified Organisation-to-NGO Coordination
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl lg:text-5xl">
              Pagirvu – Food and Essential Resource Donation Management Platform
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#64716D] sm:text-lg">
              Connecting verified corporate cafeterias, caterers, and resource providers directly
              with trusted NGOs. Coordinate surplus and planned food, essential goods, direct
              handovers, and transparent confirmation records in one place.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#126B43] px-5 py-3 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] hover:bg-[#0E5837] transition-colors"
              >
                Register Organisation
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-[#D8DFDA] bg-white px-5 py-3 text-sm font-semibold text-navy-900 hover:bg-[#F7F8F6] transition-colors"
              >
                Demo Login (All 4 Roles)
              </Link>
              <Link
                to="/how-it-works"
                className="text-sm font-medium text-forest-800 hover:text-forest-950 underline underline-offset-4"
              >
                Explore Workflows
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#64716D]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-forest-700" />
                Organisation-Based Only
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-forest-700" />
                Direct Provider-to-NGO Delivery
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-forest-700" />
                No Payment Gateway or Wallet
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-[#E5E9E6] bg-[#F1F5F3] shadow-lg">
              <img
                src={PAGIRVU_IMAGES.hero}
                alt="Packed nutritious meals and essential care boxes ready for NGO coordination"
                className="h-72 w-full object-cover sm:h-96"
              />
              <div className="flex items-center justify-between border-t border-[#E5E9E6] bg-white px-5 py-3 text-xs text-[#64716D]">
                <span>Transparent coordination without platform-held funds or logistics</span>
                <span className="font-semibold text-forest-900">Pagirvu v1.1 Prototype</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Illustrative Stats Banner */}
      <section className="border-b border-[#174E43] bg-[#073B35] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#9EE0A8]">
              Platform Activity Snapshot
            </h2>
            <span className="rounded-full border border-[#174E43] bg-[#0B4A42] px-3 py-0.5 text-[11px] text-[#D8E5DF]">
              Illustrative Demo Statistics (Fictional Prototype Data)
            </span>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            <div className="rounded-xl border border-[#174E43] bg-[#0B4A42]/60 p-4">
              <p className="text-2xl font-bold text-white tabular-nums">{approvedOrgsCount}</p>
              <p className="mt-1 text-xs text-[#D8E5DF]">Verified Providers &amp; NGOs (Demo)</p>
            </div>
            <div className="rounded-xl border border-[#174E43] bg-[#0B4A42]/60 p-4">
              <p className="text-2xl font-bold text-[#9EE0A8] tabular-nums">{totalFoodUnits}</p>
              <p className="mt-1 text-xs text-[#D8E5DF]">Food Portions &amp; Packs Listed</p>
            </div>
            <div className="rounded-xl border border-[#174E43] bg-[#0B4A42]/60 p-4">
              <p className="text-2xl font-bold text-[#FCD34D] tabular-nums">{totalGoodsUnits}</p>
              <p className="mt-1 text-xs text-[#D8E5DF]">Essential Goods Units Offered</p>
            </div>
            <div className="rounded-xl border border-[#174E43] bg-[#0B4A42]/60 p-4">
              <p className="text-2xl font-bold text-[#93C5FD] tabular-nums">
                ₹{confirmedMoney.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-[#D8E5DF]">NGO-Confirmed Direct Contributions</p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Donation Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Three Structured Donation Categories
          </h2>
          <p className="mt-2 text-sm text-[#64716D] sm:text-base">
            Every category follows clear accountability rules from listing and requirement matching
            to confirmation and reporting.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <img
              src={PAGIRVU_IMAGES.food}
              alt="Prepared surplus and planned food trays"
              className="h-44 w-full object-cover"
            />
            <div className="p-5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#DFF2E3] text-[#176B3C]">
                <Utensils className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-navy-900">
                1. Food (Surplus &amp; Planned)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64716D]">
                Supports unserved surplus meals from cafeterias and events, plus meals intentionally
                planned for verified NGOs, capturing preparation and last-consumption deadlines.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <img
              src={PAGIRVU_IMAGES.goods}
              alt="Essential blankets, books, stationery, and clothes"
              className="h-44 w-full object-cover"
            />
            <div className="p-5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF0D2] text-[#94600A]">
                <Package className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-navy-900">2. Goods &amp; Gifts</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64716D]">
                Organisations donate clothes, blankets, books, stationery, toys, and household
                essentials with item condition, controlled units, and NGO condition confirmation.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div>
              <div className="flex h-44 flex-col justify-center rounded-lg border border-[#C8DFF5] bg-[#E3EFFB]/50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#285D99]">
                  Direct External Payment Record Only
                </p>
                <p className="mt-2 text-sm font-medium text-navy-900">
                  Donor contacts and pays the verified NGO directly outside Pagirvu.
                </p>
                <p className="mt-2 text-xs text-[#64716D]">
                  No payment gateway • No wallet • No escrow • No card/UPI PIN storage
                </p>
              </div>
              <div className="mt-5 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#E3EFFB] text-[#285D99]">
                <Coins className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-navy-900">
                3. Direct Money Tracking
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64716D]">
                Verified NGOs share official contact and donation instructions. Donors log reported
                amounts, and NGOs independently confirm, update, or dispute them.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How Pagirvu Works */}
      <section className="border-y border-[#E5E9E6] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">How Pagirvu Works</h2>
            <p className="mt-2 text-sm text-[#64716D]">
              A controlled five-phase workflow designed for institutional accountability.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                icon: Building2,
                title: 'Register & Verify',
                text: 'Providers and NGOs register, upload supporting documents, and submit for Admin verification.',
              },
              {
                step: '02',
                icon: HeartHandshake,
                title: 'Match Offers & Needs',
                text: 'Providers publish offers or respond to NGO requirements; NGOs request listings with revision support.',
              },
              {
                step: '03',
                icon: Truck,
                title: 'Direct Batch Handover',
                text: 'Providers deliver directly to NGOs in one or more tracked batches; NGOs confirm actual quantity received.',
              },
              {
                step: '04',
                icon: ClipboardCheck,
                title: 'Distribute & Monitor',
                text: 'NGOs record beneficiary distribution within received totals; Admins and Managers view reports & audits.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6]/70 p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-700">STEP {item.step}</span>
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
              For Donor / Provider Organisations
            </span>
            <h3 className="mt-2 text-xl font-bold text-navy-900">
              Zero-Waste Coordination with Verified Trusts
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#64716D]">
              <li>• Publish Surplus Food, Planned Food, and Essential Goods from one organisation profile.</li>
              <li>• Respond directly to verified NGO requirements or allocate one offer across multiple NGOs.</li>
              <li>• Propose revised quantities transparently before locking accepted allocations.</li>
              <li>• Track physical delivery batches, NGO receipt confirmations, and external money logs.</li>
            </ul>
          </div>
          <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              For Trusts &amp; NGOs
            </span>
            <h3 className="mt-2 text-xl font-bold text-navy-900">
              Reliable Resource Discovery &amp; Receipt Accountability
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#64716D]">
              <li>• Publish dated meal and essential goods requirements visible to verified providers.</li>
              <li>• Browse real-time remaining quantities with controlled compatible units.</li>
              <li>• Confirm actual quantities received per delivery batch and flag partial receipts.</li>
              <li>• Record beneficiary distributions strictly grounded in confirmed receipts.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
