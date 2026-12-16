import React, { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DocumentPreviewModal } from '../../components/dialogs/DocumentPreviewModal';
import { OrgDetailModal } from '../../components/dialogs/OrgDetailModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { Organisation, OrganisationType, VerificationDocument } from '../../types';
import { getVerificationStatusLabel } from '../../utils/format';

export const AdminDirectoryPage: React.FC<{ organisationType: OrganisationType }> = ({
  organisationType,
}) => {
  const { state, currentUser, runAsyncAction } = useDemoApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedOrg, setSelectedOrg] = useState<Organisation | null>(null);
  const [previewDoc, setPreviewDoc] = useState<VerificationDocument | null>(null);

  const list = useMemo(() => {
    return state.organisations.filter((o) => {
      if (o.organisationType !== organisationType) return false;
      const matchStat = statusFilter === 'ALL' || o.verificationStatus === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.contactPerson.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q);
      return matchStat && matchSearch;
    });
  }, [state.organisations, organisationType, statusFilter, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={organisationType === 'PROVIDER' ? 'Registered Providers' : 'Registered Trusts & NGOs'}
        description={`Search, filter, inspect verification documents, and manage ${
          organisationType === 'PROVIDER' ? 'Provider' : 'NGO'
        } statuses.`}
      />

      <div className="flex flex-wrap gap-3 rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by organisation, contact person, or city..."
            className="w-full rounded-lg border border-[#D8DFDA] py-2 pl-9 pr-3 text-sm"
          />
        </div>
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
                <th className="px-5 py-3">Organisation</th>
                <th className="px-5 py-3">Capabilities / Reg</th>
                <th className="px-5 py-3">Verification</th>
                <th className="px-5 py-3">Org Status</th>
                <th className="px-5 py-3">History</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {list.map((org) => {
                const activityCount =
                  organisationType === 'PROVIDER'
                    ? state.foodDonations.filter((f) => f.providerOrganisationId === org.id)
                        .length +
                      state.goodsDonations.filter((g) => g.providerOrganisationId === org.id).length
                    : state.foodDonationRequests.filter((r) => r.ngoOrganisationId === org.id)
                        .length +
                      state.goodsDonationRequests.filter((r) => r.ngoOrganisationId === org.id)
                        .length;
                return (
                  <tr key={org.id} className="hover:bg-[#F7F8F6]/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{org.name}</p>
                      <p className="text-xs text-[#64716D]">
                        {org.contactPerson} • {org.contactPhone}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#64716D]">
                      <p>
                        {org.isIndividualOrganizer
                          ? `Event-Based Individual • ${org.city}`
                          : `${org.registrationNumber} • ${org.city}`}
                      </p>
                      {organisationType === 'PROVIDER' && (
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
                      <StatusBadge
                        status={org.verificationStatus}
                        label={getVerificationStatusLabel(
                          org.verificationStatus,
                          org.isIndividualOrganizer,
                        )}
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={org.organisationStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#64716D]">
                      {activityCount} donation records
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrg(org)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Profile &amp; Docs
                        </button>
                        {org.organisationStatus === 'ACTIVE' && org.verificationStatus === 'APPROVED' ? (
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
                            className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-950 hover:bg-amber-100"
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
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                          >
                            Reactivate
                          </button>
                        ) : null}
                      </div>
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
