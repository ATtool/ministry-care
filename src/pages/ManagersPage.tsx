import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  MessageCircle,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import {
  createManagerInvite,
  fetchChurchPendingInvites,
  removeChurchManager,
  revokeManagerInvite,
  updateManagerRolePermissions,
} from '../services/managers';
import type {
  ChurchManager,
  ManagerInvite,
  ManagerPermissions,
  ManagerRole,
} from '../types';
import {
  getDefaultPermissionsForRole,
  makeWhatsAppShareTextLink,
} from '../utils/helpers';

const ROLES: ManagerRole[] = ['Elder', 'Deacon', 'Treasurer', 'Clerk', 'Custom'];
const PERM_KEYS: (keyof ManagerPermissions)[] = [
  'can_view_members',
  'can_propose_member_edits',
  'can_submit_attendance',
  'direct_submit_routine_attendance',
  'can_view_visits',
  'can_submit_offerings',
  'can_view_offerings',
  'direct_submit_routine_offerings',
];

export const ManagersPage: React.FC = () => {
  const { churchId } = useParams<{ churchId: string }>();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles, firebaseUser, profile, showToast } = useApp();

  const bundle = useMemo(
    () => bundles.find((b) => b.church.id === churchId) || null,
    [bundles, churchId]
  );

  const [pendingInvites, setPendingInvites] = useState<ManagerInvite[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [editingManager, setEditingManager] = useState<ChurchManager | null>(null);

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ManagerRole>('Elder');
  const [permissions, setPermissions] = useState<ManagerPermissions>(() =>
    getDefaultPermissionsForRole('Elder')
  );
  const [createdInvite, setCreatedInvite] = useState<ManagerInvite | null>(null);
  const [saving, setSaving] = useState(false);

  const loadInvites = useCallback(async () => {
    if (!churchId) return;
    try {
      const list = await fetchChurchPendingInvites(churchId);
      setPendingInvites(list);
    } catch {
      // ignore offline
    }
  }, [churchId]);

  useEffect(() => {
    loadInvites();
  }, [loadInvites]);

  if (!bundle || bundle.myRole !== 'Owner') {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/churches')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-teal-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('common.back')}</span>
        </button>
        <p className="text-sm text-slate-500">Only the church owner can manage roles.</p>
      </div>
    );
  }

  const activeManagers = bundle.managers.filter((m) => m.status === 'active');

  const openAddModal = () => {
    setEditingManager(null);
    setEmail('');
    setRole('Elder');
    setPermissions(getDefaultPermissionsForRole('Elder'));
    setCreatedInvite(null);
    setAddOpen(true);
  };

  const openEditModal = (mgr: ChurchManager) => {
    setEditingManager(mgr);
    setEmail(mgr.email);
    setRole(mgr.role);
    setPermissions({ ...mgr.permissions });
    setCreatedInvite(null);
    setAddOpen(true);
  };

  const handleRoleChange = (nextRole: ManagerRole) => {
    setRole(nextRole);
    setPermissions(getDefaultPermissionsForRole(nextRole));
  };

  const togglePerm = (key: keyof ManagerPermissions) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    try {
      if (editingManager) {
        await updateManagerRolePermissions({
          churchId: bundle.church.id,
          managerUid: editingManager.uid,
          role,
          permissions,
        });
        showToast(t('common.saved'));
        setAddOpen(false);
      } else {
        const inv = await createManagerInvite({
          churchId: bundle.church.id,
          churchName: bundle.church.name,
          pastorUid: firebaseUser.uid,
          pastorName: profile?.display_name || firebaseUser.displayName || 'Pastor',
          invitedEmail: email,
          role,
          permissions,
        });
        setCreatedInvite(inv);
        await loadInvites();
        showToast(t('common.saved'));
      }
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveManager = async (mgr: ChurchManager) => {
    if (!window.confirm(t('managers.removeConfirm', { name: mgr.display_name || mgr.email })))
      return;
    try {
      await removeChurchManager(bundle.church.id, mgr.uid);
      showToast(t('common.saved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    }
  };

  const handleRevokeInvite = async (code: string) => {
    try {
      await revokeManagerInvite(code);
      await loadInvites();
      showToast(t('common.saved'));
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    }
  };

  const shareInviteMessage = (inv: ManagerInvite) =>
    t('managers.inviteMsg', {
      role: t(`managers.roles.${inv.role}`),
      church: inv.church_name,
      email: inv.invited_email,
      code: inv.invite_code,
    });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/churches')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {t('managers.title')}
            </h1>
            <p className="text-xs text-slate-500">{bundle.church.name}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950"
        >
          <Plus className="h-4 w-4" />
          <span>{t('managers.addManager')}</span>
        </button>
      </div>

      {/* Active Managers */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {t('managers.activeManagers')} ({activeManagers.length})
        </h2>
        {activeManagers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#111827]">
            No active managers yet.
          </div>
        ) : (
          activeManagers.map((mgr) => (
            <div
              key={mgr.uid}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-teal-500" />
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {mgr.display_name}
                  </span>
                  <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                    {t(`managers.roles.${mgr.role}`)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{mgr.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(mgr)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{t('common.edit')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveManager(mgr)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-red-600/15 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t('managers.removeManager')}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pending Invites */}
      {pendingInvites.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            {t('managers.pendingInvites')} ({pendingInvites.length})
          </h2>
          {pendingInvites.map((inv) => (
            <div
              key={inv.invite_code}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-white p-4 dark:bg-[#111827]"
            >
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {inv.invited_email} ({t(`managers.roles.${inv.role}`)})
                </p>
                <p className="mt-0.5 font-mono text-xs font-bold tracking-widest text-teal-600 dark:text-teal-400">
                  {inv.invite_code}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(inv.invite_code);
                    showToast(t('common.copied'));
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t('common.copy')}</span>
                </button>
                <a
                  href={makeWhatsAppShareTextLink(shareInviteMessage(inv))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-600/15 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{t('common.share')}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleRevokeInvite(inv.invite_code)}
                  className="inline-flex min-h-[38px] items-center rounded-xl bg-red-600/15 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400"
                >
                  {t('managers.revoke')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Manager Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingManager ? editingManager.display_name : t('managers.addManager')}
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-2 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createdInvite ? (
              <div className="space-y-4 p-5 text-center">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {t('managers.inviteCodeLabel')}
                </p>
                <div className="rounded-2xl border border-teal-500/40 bg-teal-500/10 py-4 font-mono text-3xl font-bold tracking-widest text-teal-700 dark:text-teal-300">
                  {createdInvite.invite_code}
                </div>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(createdInvite.invite_code);
                      showToast(t('common.copied'));
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Copy className="h-4 w-4" />
                    <span>{t('common.copy')}</span>
                  </button>
                  <a
                    href={makeWhatsAppShareTextLink(shareInviteMessage(createdInvite))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{t('managers.shareInvite')}</span>
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
                {!editingManager && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                      {t('managers.email')} *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('managers.role')}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as ManagerRole)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {t(`managers.roles.${r}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t('managers.permissions')}
                  </label>
                  <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    {PERM_KEYS.map((pk) => (
                      <label
                        key={pk}
                        className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        <span>{t(`managers.permLabels.${pk}`)}</span>
                        <input
                          type="checkbox"
                          checked={permissions[pk]}
                          onChange={() => togglePerm(pk)}
                          className="h-4 w-4 accent-teal-600"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setAddOpen(false)}
                    className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[42px] rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
                  >
                    {saving
                      ? t('common.loading')
                      : editingManager
                        ? t('common.save')
                        : t('managers.generateInvite')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
