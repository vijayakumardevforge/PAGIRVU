import React, { useMemo, useState } from 'react';
import { ExternalLink, Eye, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DocumentPreviewModal } from '../../components/dialogs/DocumentPreviewModal';
import { OrgDetailModal } from '../../components/dialogs/OrgDetailModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { Organisation, OrganisationType, VerificationDocument } from '../../types';
import { getVerificationStatusLabel } from '../../utils/format';
import { TAMIL_NADU_DISTRICTS } from '../../utils/tnDistricts';

export const AdminDirectoryPage: React.FC<{
  organisationType?: OrganisationType | 'ALL';
}> = ({ organisationType = 'ALL' }) => {
  const { state, currentUser, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | OrganisationType>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [selectedOrg, setSelectedOrg] = useState<Organisation | null>(null);
  const [previewDoc, setPreviewDoc] = useState<VerificationDocument | null>(null);

  const effectiveTypeFilter =
    organisationType === 'ALL' ? typeFilter : organisationType;

  const list = useMemo(() => {
    return state.organisations.filter((o) => {
      if (effectiveTypeFilter !== 'ALL' && o.organisationType !== effectiveTypeFilter) {
        return false;
      }
      const matchStat = statusFilter === 'ALL' || o.verificationStatus === statusFilter;
      const matchDistrict = districtFilter === 'ALL' || o.city === districtFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.contactPerson.toLowerCase().includes(q) ||
        o.contactEmail.toLowerCase().includes(q) ||
        o.registrationNumber.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q);
      return matchStat && matchDistrict && matchSearch;
    });
  }, [state.organisations, effectiveTypeFilter, statusFilter, districtFilter, search]);

  const title =
    organisationType === 'PROVIDER'
      ? tr('Registered Providers', 'பதிவு செய்யப்பட்ட Providers')
      : organisationType === 'NGO'
        ? tr('Registered Trusts & NGOs', 'பதிவு செய்யப்பட்ட Trusts & NGOs')
        : tr(
            'All Registered Trusts, NGOs & Providers',
            'பதிவு செய்யப்பட்ட அனைத்து Trusts, NGOs & Providers',
          );

  const description =
    organisationType === 'PROVIDER'
      ? tr(
          'Inspect full Provider profiles, event organiser records, addresses, verification documents, and account statuses.',
          'முழு Provider Profiles, நிகழ்வு ஏற்பாட்டாளர் பதிவுகள், முகவரிகள், Verification ஆவணங்கள் மற்றும் கணக்கு Status-ஐ பார்வையிடவும்.',
        )
      : organisationType === 'NGO'
        ? tr(
            'Inspect full Trust / NGO profiles, registration numbers, addresses, bank/UPI details, verification documents, and account statuses.',
            'முழு Trust / NGO Profiles, பதிவு எண்கள், முகவரிகள், Bank/UPI விவரங்கள், Verification ஆவணங்கள் மற்றும் கணக்கு Status-ஐ பார்வையிடவும்.',
          )
        : tr(
            'Browse and inspect complete profiles for all Trusts, NGOs, corporate donors, and event organisers across Tamil Nadu.',
            'தமிழ்நாடு முழுவதும் உள்ள அனைத்து Trusts, NGOs, நிறுவன Donors மற்றும் நிகழ்வு ஏற்பாட்டாளர்களின் முழு Profiles-ஐயும் பார்வையிடவும்.',
          );

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />

      <div className="flex flex-wrap gap-3 rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr(
              'Search by organisation, reg number, contact, email, or district...',
              'நிறுவனம், பதிவு எண், தொடர்பாளர், Email அல்லது மாவட்டம் மூலம் தேடுக...',
            )}
            className="w-full rounded-lg border border-[#D8DFDA] py-2 pl-9 pr-3 text-sm"
          />
        </div>
        {organisationType === 'ALL' && (
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | OrganisationType)}
            className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">{tr('All Organisation Types', 'அனைத்து நிறுவன வகைகள்')}</option>
            <option value="NGO">{tr('Trusts & NGOs', 'Trusts & NGOs')}</option>
            <option value="PROVIDER">{tr('Donors & Providers', 'Donors & Providers')}</option>
          </select>
        )}
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">{tr('All Tamil Nadu Districts', 'தமிழ்நாடு அனைத்து மாவட்டங்கள்')}</option>
          {TAMIL_NADU_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">{tr('All Verification States', 'அனைத்து Verification நிலைகள்')}</option>
          <option value="APPROVED">{tr('Approved / Verified', 'அங்கீகரிக்கப்பட்டவை')}</option>
          <option value="UNDER_REVIEW">{tr('Under Review', 'ஆய்வில்')}</option>
          <option value="PENDING">{tr('Pending', 'Pending')}</option>
          <option value="REJECTED">{tr('Rejected', 'நிராகரிக்கப்பட்டவை')}</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase text-[#64716D]">
                <th className="px-5 py-3">{tr('Organisation & Contact', 'நிறுவனம் & தொடர்பு')}</th>
                <th className="px-5 py-3">{tr('Reg Number & District', 'பதிவு எண் & மாவட்டம்')}</th>
                <th className="px-5 py-3">{tr('Verification & Status', 'Verification & Status')}</th>
                <th className="px-5 py-3">{tr('Docs & Activity', 'ஆவணங்கள் & செயல்பாடு')}</th>
                <th className="px-5 py-3 text-right">{tr('Profile Actions', 'Profile செயல்கள்')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {list.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-xs text-[#64716D]">
                    {tr(
                      'No organisations match your selected search or filters.',
                      'தேர்ந்தெடுத்த தேடல் அல்லது வடிகட்டிகளுக்கு பொருந்தும் நிறுவனங்கள் இல்லை.',
                    )}
                  </td>
                </tr>
              ) : (
                list.map((org) => {
                  const activityCount =
                    org.organisationType === 'PROVIDER'
                      ? state.foodDonations.filter((f) => f.providerOrganisationId === org.id)
                          .length +
                        state.goodsDonations.filter((g) => g.providerOrganisationId === org.id)
                          .length
                      : state.foodDonationRequests.filter((r) => r.ngoOrganisationId === org.id)
                          .length +
                        state.goodsDonationRequests.filter((r) => r.ngoOrganisationId === org.id)
                          .length;
                  const docsCount = state.verificationDocuments.filter(
                    (d) => d.organisationId === org.id && d.reviewStatus !== 'SUPERSEDED',
                  ).length;

                  return (
                    <tr key={org.id} className="hover:bg-[#F7F8F6]/70">
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/admin/organisations/${org.id}`}
                            className="font-semibold text-navy-900 hover:text-[#126B43] hover:underline"
                          >
                            {org.name}
                          </Link>
                          <span className="rounded bg-[#F1F5F3] px-1.5 py-0.5 text-[10px] font-semibold text-[#46524E]">
                            {org.isIndividualOrganizer ? 'EVENT' : org.organisationType}
                          </span>
                        </div>
                        <p className="text-xs text-[#64716D]">
                          {org.contactPerson} • {org.contactEmail} • {org.contactPhone}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#64716D]">
                        <p className="font-medium text-navy-900">
                          {org.isIndividualOrganizer
                            ? tr('Event-Based Individual', 'நிகழ்வு தனிநபர்')
                            : org.registrationNumber || tr('No Reg No.', 'பதிவு எண் இல்லை')}
                        </p>
                        <p>
                          {tr('District:', 'மாவட்டம்:')} {org.city}
                        </p>
                        {org.organisationType === 'PROVIDER' && (
                          <p className="text-[11px] text-[#64716D]">
                            {[
                              org.offersFood ? tr('Food', 'உணவு') : null,
                              org.offersGoods ? tr('Goods', 'பொருட்கள்') : null,
                              org.providerClassification,
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge
                            status={org.verificationStatus}
                            label={getVerificationStatusLabel(
                              org.verificationStatus,
                              org.isIndividualOrganizer,
                              language,
                            )}
                          />
                          <StatusBadge status={org.organisationStatus} />
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#64716D]">
                        <p className="font-medium text-navy-900">
                          {docsCount} {tr('doc(s)', 'ஆவணம்(கள்)')}
                        </p>
                        <p>
                          {activityCount} {tr('donation record(s)', 'நன்கொடை பதிவு(கள்)')}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <Link
                            to={`/admin/organisations/${org.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0E5837]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {tr('Full Profile', 'முழு Profile')}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setSelectedOrg(org)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {tr('Quick View', 'விரைவுப் பார்வை')}
                          </button>
                          {org.organisationStatus === 'ACTIVE' ? (
                            <button
                              type="button"
                              onClick={() => {
                                const owner = state.users.find((u) => u.organisationId === org.id);
                                if (currentUser && owner) {
                                  void runAsyncAction(() =>
                                    pagirvuApiService.adminUpdateUserStatus(
                                      owner.id,
                                      'SUSPENDED',
                                      'Suspended by Admin directory action.',
                                    ),
                                  );
                                }
                              }}
                              className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-950 hover:bg-amber-100"
                            >
                              {tr('Suspend', 'இடைநிறுத்து')}
                            </button>
                          ) : org.organisationStatus === 'SUSPENDED' ? (
                            <button
                              type="button"
                              onClick={() => {
                                const owner = state.users.find((u) => u.organisationId === org.id);
                                if (currentUser && owner) {
                                  void runAsyncAction(() =>
                                    pagirvuApiService.adminUpdateUserStatus(
                                      owner.id,
                                      'ACTIVE',
                                      'Reactivated by Admin.',
                                    ),
                                  );
                                }
                              }}
                              className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                            >
                              {tr('Reactivate', 'மீண்டும் செயல்படுத்து')}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <OrgDetailModal
        organisation={selectedOrg}
        documents={
          selectedOrg
            ? state.verificationDocuments.filter((d) => d.organisationId === selectedOrg.id)
            : []
        }
        allowDocumentView
        onPreviewDocument={(doc) => setPreviewDoc(doc)}
        onClose={() => setSelectedOrg(null)}
      />

      <DocumentPreviewModal
        document={previewDoc}
        organisationName={selectedOrg?.name}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
};
