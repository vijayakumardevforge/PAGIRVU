import React, { useMemo, useState } from 'react';
import { ExternalLink, Eye, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DocumentPreviewModal } from '../../components/dialogs/DocumentPreviewModal';
import { OrgDetailModal } from '../../components/dialogs/OrgDetailModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { Organisation, OrganisationType, VerificationDocument } from '../../types';
import { getVerificationStatusLabel } from '../../utils/format';
import { TAMIL_NADU_DISTRICTS } from '../../utils/tnDistricts';

export const AdminDirectoryPage: React.FC<{
  organisationType?: OrganisationType | 'ALL';
}> = ({ organisationType = 'ALL' }) => {
  const { state, currentUser, runAsyncAction } = useDemoApp();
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
      ? 'Registered Providers'
      : organisationType === 'NGO'
        ? 'Registered Trusts & NGOs'
        : 'All Registered Trusts, NGOs & Providers';

  const description =
    organisationType === 'PROVIDER'
      ? 'Inspect full Provider profiles, event organiser records, addresses, verification documents, and account statuses.'
      : organisationType === 'NGO'
        ? 'Inspect full Trust / NGO profiles, registration numbers, addresses, bank/UPI details, verification documents, and account statuses.'
        : 'Browse and inspect complete profiles for all Trusts, NGOs, corporate donors, and event organisers across Tamil Nadu.';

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
            placeholder="Search by organisation, reg number, contact, email, or district..."
            className="w-full rounded-lg border border-[#D8DFDA] py-2 pl-9 pr-3 text-sm"
          />
        </div>
        {organisationType === 'ALL' && (
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | OrganisationType)}
            className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Organisation Types</option>
            <option value="NGO">Trusts &amp; NGOs</option>
            <option value="PROVIDER">Donors &amp; Providers</option>
          </select>
        )}
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All Tamil Nadu Districts</option>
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
          <option value="ALL">All Verification States</option>
          <option value="APPROVED">Approved / Verified</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="PENDING">Pending</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase text-[#64716D]">
                <th className="px-5 py-3">Organisation &amp; Contact</th>
                <th className="px-5 py-3">Reg Number &amp; District</th>
                <th className="px-5 py-3">Verification &amp; Status</th>
                <th className="px-5 py-3">Docs &amp; Activity</th>
                <th className="px-5 py-3 text-right">Profile Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {list.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-xs text-[#64716D]">
                    No organisations match your selected search or filters.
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
                            ? 'Event-Based Individual'
                            : org.registrationNumber || 'No Reg No.'}
                        </p>
                        <p>District: {org.city}</p>
                        {org.organisationType === 'PROVIDER' && (
                          <p className="text-[11px] text-[#64716D]">
                            {[
                              org.offersFood ? 'Food' : null,
                              org.offersGoods ? 'Goods' : null,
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
                            )}
                          />
                          <StatusBadge status={org.organisationStatus} />
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#64716D]">
                        <p className="font-medium text-navy-900">{docsCount} doc(s)</p>
                        <p>{activityCount} donation record(s)</p>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <Link
                            to={`/admin/organisations/${org.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0E5837]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Full Profile
                          </Link>
                          <button
                            type="button"
                            onClick={() => setSelectedOrg(org)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Quick View
                          </button>
                          {org.organisationStatus === 'ACTIVE' &&
                          org.verificationStatus === 'APPROVED' ? (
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
                              Suspend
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
                              Reactivate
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
