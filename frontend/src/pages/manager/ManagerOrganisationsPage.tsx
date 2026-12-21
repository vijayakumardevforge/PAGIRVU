import React, { useMemo, useState } from 'react';
import { Eye, Lock, Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { OrgDetailModal } from '../../components/dialogs/OrgDetailModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { Organisation } from '../../types';
import { getVerificationStatusLabel } from '../../utils/format';

export const ManagerOrganisationsPage: React.FC = () => {
  const { state } = useDemoApp();
  const { tr, language } = useLanguage();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? 'ALL');
  const [orgStatusFilter, setOrgStatusFilter] = useState(
    searchParams.get('orgStatus') ?? 'ALL',
  );
  const [selectedOrg, setSelectedOrg] = useState<Organisation | null>(null);

  const filtered = useMemo(() => {
    return state.organisations.filter((o) => {
      const matchType = typeFilter === 'ALL' || o.organisationType === typeFilter;
      const matchVer = statusFilter === 'ALL' || o.verificationStatus === statusFilter;
      const matchOrgStat =
        orgStatusFilter === 'ALL' || o.organisationStatus === orgStatusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || o.name.toLowerCase().includes(q) || o.city.toLowerCase().includes(q);
      return matchType && matchVer && matchOrgStat && matchSearch;
    });
  }, [state.organisations, typeFilter, statusFilter, orgStatusFilter, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Organisations Overview', 'நிறுவனங்கள் மேலோட்டம்')}
        description={tr(
          'View all providers and NGOs, their verification status, and activity counts. Private verification documents are blocked for Manager / Owner.',
          'அனைத்து Providers மற்றும் NGOs, அவற்றின் Verification Status மற்றும் செயல்பாடுகளைப் பார்க்கவும். தனிப்பட்ட ஆவணங்கள் Admin-க்கு மட்டுமே.',
        )}
        badge={
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-900">
            <Lock className="h-3 w-3" /> {tr('Private Docs Restricted', 'தனிப்பட்ட ஆவணங்கள் பூட்டப்பட்டுள்ளன')}
          </span>
        }
      />

      <div className="flex flex-wrap gap-3 rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('Search organisation name or city...', 'நிறுவனப் பெயர் அல்லது மாவட்டம் தேடுக...')}
            className="w-full rounded-lg border border-[#D8DFDA] py-2 pl-9 pr-3 text-sm focus:border-forest-700 focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">{tr('All Types', 'அனைத்து வகைகள்')}</option>
          <option value="PROVIDER">Providers</option>
          <option value="NGO">Trusts / NGOs</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">{tr('All Verification', 'அனைத்து Verification')}</option>
          <option value="APPROVED">{tr('Approved / Verified', 'அனுமதிக்கப்பட்டது')}</option>
          <option value="UNDER_REVIEW">{tr('Under Review', 'ஆய்வில்')}</option>
          <option value="PENDING">{tr('Pending', 'நிலுவையில்')}</option>
          <option value="REJECTED">{tr('Rejected', 'நிராகரிக்கப்பட்டது')}</option>
        </select>
        <select
          value={orgStatusFilter}
          onChange={(e) => setOrgStatusFilter(e.target.value)}
          className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">{tr('All Account Status', 'அனைத்து கணக்கு Status')}</option>
          <option value="ACTIVE">{tr('Active', 'செயலில்')}</option>
          <option value="SUSPENDED">{tr('Suspended', 'நிறுத்தப்பட்டது')}</option>
          <option value="INACTIVE">{tr('Inactive', 'செயலில் இல்லை')}</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="pg-table-head">
              <tr>
                <th className="px-5 py-3 font-semibold">{tr('Organisation', 'நிறுவனம்')}</th>
                <th className="px-5 py-3 font-semibold">{tr('Type', 'வகை')}</th>
                <th className="px-5 py-3 font-semibold">Verification</th>
                <th className="px-5 py-3 font-semibold">{tr('Org Status', 'நிறுவன Status')}</th>
                <th className="px-5 py-3 font-semibold">{tr('Activity', 'செயல்பாடு')}</th>
                <th className="px-5 py-3 text-right font-semibold">{tr('Details', 'விவரம்')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {filtered.map((org) => {
                const foodOffers = state.foodDonations.filter(
                  (f) => f.providerOrganisationId === org.id,
                ).length;
                const goodsOffers = state.goodsDonations.filter(
                  (g) => g.providerOrganisationId === org.id,
                ).length;
                const ngoReqs =
                  state.foodRequirements.filter((r) => r.ngoOrganisationId === org.id).length +
                  state.goodsRequirements.filter((r) => r.ngoOrganisationId === org.id).length;
                return (
                  <tr key={org.id} className="hover:bg-[#F7F8F6]/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#182329]">{org.name}</p>
                      <p className="text-[12px] text-[#64716D]">
                        {org.contactPerson} • {org.city}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-[12px] font-medium text-[#46524E]">
                      {org.organisationType}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        status={org.verificationStatus}
                        label={getVerificationStatusLabel(
                          org.verificationStatus,
                          org.isIndividualOrganizer,
                          language,
                        )}
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={org.organisationStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-[12px] text-[#64716D]">
                      {org.organisationType === 'PROVIDER'
                        ? tr(`${foodOffers} Food • ${goodsOffers} Goods`, `${foodOffers} உணவு • ${goodsOffers} பொருட்கள்`)
                        : tr(`${ngoReqs} Published Requirements`, `${ngoReqs} தேவைப் பதிவுகள்`)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrg(org)}
                        className="pg-btn-secondary px-3 py-1.5 text-[12px]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {tr('Inspect', 'விவரம் பார்க்க')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <OrgDetailModal
        organisation={selectedOrg}
        documents={[]}
        allowDocumentView={false}
        onClose={() => setSelectedOrg(null)}
      />
    </div>
  );
};
