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
    <div className="space-y-2.5 lg:space-y-4">
      <div className="hidden flex-wrap items-center justify-between gap-2 lg:flex">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/churches')}
            className="app-btn-secondary h-8 w-8 p-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('managers.title')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">{bundle.church.name}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="app-btn-primary h-9 px-4 text-xs"
        >
          <Plus className="h-4 w-4" />
          <span>{t('managers.addManager').replace(/^\+\s*/, '')}</span>
        </button>
      </div>

      {/* Active Managers */}
      <div className="space-y-1.5">
        <h2 className="px-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 lg:px-1">
          {t('managers.activeManagers')} ({activeManagers.length})
        </h2>
        {activeManagers.length === 0 ? (
          <div className="app-section p-5 text-center text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
            No active managers yet.
          </div>
        ) : (
          <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
            {activeManagers.map((mgr) => (
              <div
                key={mgr.uid}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0082E6] dark:text-white" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {mgr.display_name}
                    </span>
                    <span className="rounded-full bg-[#0082E6]/10 px-2 py-0.5 text-[10px] font-medium text-[#0070CC] dark:bg-white/[0.08] dark:text-zinc-300">
                      {t(`managers.roles.${mgr.role}`)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">{mgr.email}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(mgr)}
                    className="app-btn-secondary h-7 px-2.5 text-[11px]"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>{t('common.edit')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveManager(mgr)}
                    className="inline-flex h-7 items-center gap-1 rounded-full bg-red-500/10 px-2.5 text-[11px] font-medium text-red-600 dark:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>{t('managers.removeManager')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending Invites */}
      {pendingInvites.length > 0 && (
        <div className="space-y-1.5">
          <h2 className="px-3.5 text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 lg:px-1">
            {t('managers.pendingInvites')} ({pendingInvites.length})
          </h2>
          <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
            {pendingInvites.map((inv) => (
              <div
                key={inv.invite_code}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {inv.invited_email} ({t(`managers.roles.${inv.role}`)})
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold tracking-widest text-[#0082E6] dark:text-zinc-300">
                    {inv.invite_code}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(inv.invite_code);
                      showToast(t('common.copied'));
                    }}
                    className="app-btn-secondary h-7 px-2.5 text-[11px]"
                  >
                    <Copy className="h-3 w-3" />
                    <span>{t('common.copy')}</span>
                  </button>
                  <a
                    href={makeWhatsAppShareTextLink(shareInviteMessage(inv))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 text-[11px] font-medium text-emerald-700 dark:bg-white/[0.08] dark:text-emerald-400"
                  >
                    <MessageCircle className="h-3 w-3" />
                    <span>{t('common.share')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRevokeInvite(inv.invite_code)}
                    className="inline-flex h-7 items-center rounded-full bg-red-500/10 px-2.5 text-[11px] font-medium text-red-600 dark:text-red-400"
                  >
                    {t('managers.revoke')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Native FAB */}
      <button
        type="button"
        onClick={openAddModal}
        aria-label={t('managers.addManager')}
        className="fixed bottom-16 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#0082E6] text-white shadow-lg transition active:scale-95 dark:bg-white dark:text-black lg:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Add / Edit Manager Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#0A0A0C] dark:ring-1 dark:ring-white/10 sm:rounded-2xl">
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 dark:bg-zinc-700 sm:hidden" />
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/[0.08] sm:px-5 sm:py-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingManager ? editingManager.display_name : t('managers.addManager').replace(/^\+\s*/, '')}
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createdInvite ? (
              <div className="space-y-3 p-4 text-center sm:p-5">
                <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 sm:text-sm">
                  {t('managers.inviteCodeLabel')}
                </p>
                <div className="rounded-xl bg-[#F8FAFC] py-3 font-mono text-2xl font-bold tracking-widest text-[#0082E6] dark:bg-[#141416] dark:text-white sm:text-3xl">
                  {createdInvite.invite_code}
                </div>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(createdInvite.invite_code);
                      showToast(t('common.copied'));
                    }}
                    className="app-btn-secondary h-9 px-3.5 text-xs"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t('common.copy')}</span>
                  </button>
                  <a
                    href={makeWhatsAppShareTextLink(shareInviteMessage(createdInvite))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{t('managers.shareInvite')}</span>
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex-1 space-y-3 overflow-y-auto p-4 sm:space-y-4 sm:p-5">
                {!editingManager && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-zinc-400">
                      {t('managers.email')} *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="app-input"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-zinc-400">
                    {t('managers.role')}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as ManagerRole)}
                    className="app-input"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {t(`managers.roles.${r}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-zinc-400">
                    {t('managers.permissions')}
                  </label>
                  <div className="divide-y divide-slate-100 rounded-xl bg-[#F8FAFC] px-3 dark:divide-white/[0.06] dark:bg-[#141416]">
                    {PERM_KEYS.map((pk) => (
                      <label
                        key={pk}
                        className="flex cursor-pointer items-center justify-between gap-3 py-2.5 text-xs font-medium text-slate-700 dark:text-zinc-300"
                      >
                        <span>{t(`managers.permLabels.${pk}`)}</span>
                        <input
                          type="checkbox"
                          checked={permissions[pk]}
                          onChange={() => togglePerm(pk)}
                          className="h-4 w-4 accent-[#0082E6] dark:accent-white"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setAddOpen(false)}
                    className="app-btn-secondary h-9 px-3.5 text-xs"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="app-btn-primary h-9 px-4 text-xs"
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
