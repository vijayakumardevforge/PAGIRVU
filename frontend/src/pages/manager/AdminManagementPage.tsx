import React, { useState } from 'react';
import { Edit2, Plus, Power, UserCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog, Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { User } from '../../types';
import { formatDateTime } from '../../utils/format';
import { validatePasswordStrength } from '../../utils/validation';

export const AdminManagementPage: React.FC = () => {
  const { state, currentUser, runAsyncAction } = useDemoApp();
  const { tr } = useLanguage();
  const admins = state.users.filter((u) => u.role === 'ADMIN');

  const [createOpen, setCreateOpen] = useState(false);
  const [editAdmin, setEditAdmin] = useState<User | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<User | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setFormError('');
    setCreateOpen(true);
  };

  const openEdit = (adm: User) => {
    setEditAdmin(adm);
    setFullName(adm.fullName);
    setPhone(adm.phone);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!currentUser || !fullName.trim() || !email.trim() || !phone.trim()) {
      return;
    }
    const pwdErr = validatePasswordStrength(password, 'Initial Password');
    if (pwdErr) {
      setFormError(pwdErr);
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
        title={tr('Admin Account Management', 'Admin கணக்கு மேலாண்மை')}
        description={tr(
          'Create, edit, activate, or deactivate Admin accounts. Public registration never permits creating Admin accounts.',
          'Admin கணக்குகளை உருவாக்கவும், திருத்தவும், செயல்படுத்தவும் அல்லது நிறுத்தவும்.',
        )}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
          >
            <Plus className="h-4 w-4" />
            {tr('Create Admin Account', 'Admin கணக்கு உருவாக்கு')}
          </button>
        }
      />

      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase tracking-wider text-[#64716D]">
                <th className="px-5 py-3">{tr('Admin Name', 'Admin பெயர்')}</th>
                <th className="px-5 py-3">Login Email</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">{tr('Created', 'உருவாக்கிய தேதி')}</th>
                <th className="px-5 py-3 text-right">{tr('Actions', 'செயல்கள்')}</th>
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
                        {tr('Edit', 'திருத்து')}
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
                            <Power className="h-3.5 w-3.5" /> {tr('Deactivate', 'நிறுத்து')}
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" /> {tr('Activate', 'செயல்படுத்து')}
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
        title={tr('Create Admin Account', 'Admin கணக்கு உருவாக்கு')}
        subtitle={tr('Only Manager / Owner can provision Admin accounts.', 'Manager / Owner மட்டுமே Admin கணக்கை உருவாக்க முடியும்.')}
        maxWidth="md"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#46524E]">{tr('Full Name *', 'முழுப் பெயர் *')}</label>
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
            <label className="block text-xs font-medium text-[#46524E]">{tr('Phone Number *', 'Phone எண் *')}</label>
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
              {tr('Initial Password (min 8 chars) *', 'Password (குறைந்தது 8 எழுத்துகள்) *')}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (formError) setFormError('');
              }}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder={tr('e.g., AdminOps@2026', 'எ.கா: AdminOps@2026')}
            />
            <p className="mt-1 text-[11px] text-[#64716D]">
              {tr(
                'At least 8 chars, 1 uppercase (A-Z) & 1 special character (@, #, $, !).',
                'குறைந்தது 8 எழுத்துகள், 1 பெரிய எழுத்து (A-Z) மற்றும் 1 சிறப்புக் குறியீடு (@, #, $, !).',
              )}
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              {tr('Cancel', 'ரத்து செய்')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              {tr('Create Admin', 'Admin உருவாக்கு')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Admin Modal */}
      <Modal
        open={Boolean(editAdmin)}
        onClose={() => setEditAdmin(null)}
        title={tr('Edit Admin Account', 'Admin விவரம் திருத்து')}
        subtitle={editAdmin?.email}
        maxWidth="md"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">{tr('Full Name *', 'முழுப் பெயர் *')}</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">{tr('Phone Number *', 'Phone எண் *')}</label>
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
              {tr('Cancel', 'ரத்து செய்')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              {tr('Save Changes', 'மாற்றங்களைச் சேமி')}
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
            ? tr('Deactivate Admin Account?', 'Admin கணக்கை நிறுத்தவா?')
            : tr('Activate Admin Account?', 'Admin கணக்கைச் செயல்படுத்தவா?')
        }
        message={
          confirmToggle?.accountStatus === 'ACTIVE'
            ? tr(
                `Deactivating ${confirmToggle?.fullName} immediately revokes active access and prevents further login.`,
                `${confirmToggle?.fullName} கணக்கை நிறுத்தினால் உடனடியாக Login அணுகல் முடக்கப்படும்.`,
              )
            : tr(
                `Reactivate Admin access for ${confirmToggle?.fullName}?`,
                `${confirmToggle?.fullName}-க்கான Admin அணுகலை மீண்டும் செயல்படுத்தவா?`,
              )
        }
        confirmLabel={
          confirmToggle?.accountStatus === 'ACTIVE'
            ? tr('Deactivate Admin', 'நிறுத்து')
            : tr('Activate', 'செயல்படுத்து')
        }
        tone={confirmToggle?.accountStatus === 'ACTIVE' ? 'danger' : 'primary'}
      />
    </div>
  );
};
