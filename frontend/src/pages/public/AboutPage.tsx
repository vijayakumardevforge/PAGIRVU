import React from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AboutPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-8 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          About Pagirvu
        </span>
        <h1 className="mt-2 text-3xl font-bold text-navy-900">
          Pagirvu – Food and Essential Resource Donation Management Platform
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#64716D] sm:text-base">
          Pagirvu is an organisation-based web platform connecting approved food and resource
          providers—including corporate cafeterias, hotels, restaurants, event caterers, and
          goods donors—with verified charitable trusts and non-governmental organisations (NGOs).
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-5">
            <h2 className="text-base font-semibold text-navy-900">Problem Statement</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64716D]">
              Organisations with unserved prepared food or useful non-food essentials often do not
              know which nearby NGOs need resources, while trusts lack structured visibility into
              available donations. Informal phone coordination makes acceptance, direct delivery
              handover, partial receipt, and confirmation hard to track.
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-5">
            <h2 className="text-base font-semibold text-navy-900">Platform Objectives</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-[#64716D]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                Connect approved providers with verified trusts and NGOs.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                Support Surplus Food, Planned Food, and Essential Goods workflows.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                Record and confirm direct external money contributions without handling funds.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                Maintain auditable handovers, receipt confirmations, distributions, and reports.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="text-sm text-amber-950">
              <strong>Explicit Scope Boundaries:</strong> Pagirvu does not include individual
              donor accounts, delivery-partner logistics, food inspection/warehousing, uncooked
              groceries, or payment gateways/wallets. Food and goods are delivered directly by the
              provider to the NGO, and money contributions occur externally between donor and NGO.
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/how-it-works"
            className="rounded-lg bg-[#126B43] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0E5837]"
          >
            View Detailed Workflows
          </Link>
          <Link
            to="/login"
            className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2.5 text-sm font-medium text-navy-900 hover:bg-[#F7F8F6]"
          >
            Try Demo Portal
          </Link>
        </div>
      </div>
    </div>
  );
};
