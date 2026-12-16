import React, { useState } from 'react';
import { Edit2, Plus, Power, UserCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog, Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { User } from '../../types';
import { formatDateTime } from '../../utils/format';

export const AdminManagementPage: React.FC = () => {
  const { state, currentUser, runAsyncAction } = useDemoApp();
  const admins = state.users.filter((u) => u.role === 'ADMIN');

  const [createOpen, setCreateOpen] = useState(false);
  const [editAdmin, setEditAdmin] = useState<User | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<User | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const openCreate = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setCreateOpen(true);
  };

  const openEdit = (adm: User) => {
    setEditAdmin(adm);
    setFullName(adm.fullName);
    setPhone(adm.phone);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !fullName.trim() || !email.trim() || !phone.trim() || password.length < 8) {
      return;
    }
    const ok = await runAsyncAction(() =>
      pagirvuApiService.managerCreateAdmin({
        fullName,
        email,
        phoneNumber: phone,
        password,
      }),
    );
    if (ok) {
      setPassword('');
      setCreateOpen(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !editAdmin || !fullName.trim() || !phone.trim()) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.managerUpdateAdmin(editAdmin.id, {
        fullName,
        phoneNumber: phone,
      }),
    );
    if (ok) setEditAdmin(null);
  };

  const handleConfirmStatus = async () => {
    if (!currentUser || !confirmToggle) return;
    const nextStatus = confirmToggle.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const ok = await runAsyncAction(() =>
      pagirvuApiService.managerUpdateAdminStatus(
        confirmToggle.id,
        nextStatus,
        `Status changed to ${nextStatus} from Manager Admin Management`,
      ),
    );
    if (ok) {
      setConfirmToggle(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Account Management"
        description="Create, edit, activate, or deactivate Admin accounts. Public registration never permits creating Admin accounts."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
          >
            <Plus className="h-4 w-4" />
            Create Admin Account
          </button>
        }
      />

      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase tracking-wider text-[#64716D]">
                <th className="px-5 py-3">Admin Name</th>
                <th className="px-5 py-3">Login Email</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {admins.map((adm) => (
                <tr key={adm.id} className="hover:bg-[#F7F8F6]/70">
                  <td className="px-5 py-3.5 font-medium text-navy-900">{adm.fullName}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#64716D]">{adm.email}</td>
                  <td className="px-5 py-3.5 text-xs text-[#64716D]">{adm.phone}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={adm.accountStatus} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#64716D]">
                    {formatDateTime(adm.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(adm)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmToggle(adm)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                          adm.accountStatus === 'ACTIVE'
                            ? 'border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                            : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        {adm.accountStatus === 'ACTIVE' ? (
                          <>
                            <Power className="h-3.5 w-3.5" /> Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" /> Activate
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Admin Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Admin Account"
        subtitle="Only Manager / Owner can provision Admin accounts in PostgreSQL."
        maxWidth="md"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="e.g., Meenakshi Sundaram"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Admin Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="admin.ops@pagirvu.local"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Phone Number *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="+91 98400 00000"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              Initial Password (min 8 chars) *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="At least 8 characters"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              Create Admin
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Admin Modal */}
      <Modal
        open={Boolean(editAdmin)}
        onClose={() => setEditAdmin(null)}
        title="Edit Admin Account"
        subtitle={editAdmin?.email}
        maxWidth="md"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Phone Number *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditAdmin(null)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmToggle)}
        onClose={() => setConfirmToggle(null)}
        onConfirm={handleConfirmStatus}
        title={
          confirmToggle?.accountStatus === 'ACTIVE'
            ? 'Deactivate Admin Account?'
            : 'Activate Admin Account?'
        }
        message={
          confirmToggle?.accountStatus === 'ACTIVE'
            ? `Deactivating ${confirmToggle?.fullName} immediately invalidates active access in PostgreSQL and prevents further login.`
            : `Reactivate Admin access for ${confirmToggle?.fullName}?`
        }
        confirmLabel={confirmToggle?.accountStatus === 'ACTIVE' ? 'Deactivate Admin' : 'Activate'}
        tone={confirmToggle?.accountStatus === 'ACTIVE' ? 'danger' : 'primary'}
      />
    </div>
  );
};
