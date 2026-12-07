import React, { useState } from 'react';
import {
  Archive,
  ArrowRightLeft,
  Download,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchFormModal } from '../components/ChurchFormModal';
import { deleteChurchCascade } from '../services/churches';
import type { Church } from '../types';

export const ChurchesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles, showToast } = useApp();

  const [formOpen, setFormOpen] = useState(false);
  const [editingChurch, setEditingChurch] = useState<Church | null>(null);
  const [deletingChurch, setDeletingChurch] = useState<Church | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingBusy, setDeletingBusy] = useState(false);

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingChurch) return;
    if (deleteConfirmText.trim() !== deletingChurch.name.trim()) return;
    setDeletingBusy(true);
    try {
      await deleteChurchCascade(deletingChurch.id);
      showToast(t('common.saved'));
      setDeletingChurch(null);
      setDeleteConfirmText('');
    } catch {
      showToast(t('common.errorGeneric'), 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-2.5 lg:space-y-4">
      <div className="hidden items-center justify-between gap-2 lg:flex">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('church.manageTitle')}
        </h1>
        <button
          type="button"
          onClick={() => {
            setEditingChurch(null);
            setFormOpen(true);
          }}
          className="app-btn-primary h-9 px-4 text-xs"
        >
          <Plus className="h-4 w-4" />
          <span>{t('church.createTitle')}</span>
        </button>
      </div>

      {/* Paytm-style Quick Action Bar */}
      <div className="app-section grid grid-cols-3 divide-x divide-slate-100 py-3 dark:divide-white/[0.06]">
        <button
          type="button"
          onClick={() => navigate('/transfer?mode=import')}
          className="flex flex-col items-center justify-center gap-1.5 px-2 py-1 text-center transition active:scale-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF] text-[#0082E6] dark:bg-[#161618] dark:text-white">
            <Download className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-medium leading-tight text-slate-700 dark:text-zinc-300">
            {t('church.importBtn')}
          </span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/transfer')}
          className="flex flex-col items-center justify-center gap-1.5 px-2 py-1 text-center transition active:scale-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF] text-[#0082E6] dark:bg-[#161618] dark:text-white">
            <ArrowRightLeft className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-medium leading-tight text-slate-700 dark:text-zinc-300">
            {t('church.transferBtn')}
          </span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/past-churches')}
          className="flex flex-col items-center justify-center gap-1.5 px-2 py-1 text-center transition active:scale-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF] text-[#0082E6] dark:bg-[#161618] dark:text-white">
            <Archive className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-medium leading-tight text-slate-700 dark:text-zinc-300">
            {t('church.pastArchiveBtn')}
          </span>
        </button>
      </div>

      {/* Live Churches Clean List */}
      <div className="app-section divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
        {bundles.map((b) => {
          const ch = b.church;
          const isOwner = b.myRole === 'Owner';
          return (
            <div key={ch.id} className="px-4 py-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                      {ch.name}
                    </h2>
                    <span className="rounded-full bg-[#0082E6]/10 px-2 py-0.5 text-[10px] font-medium text-[#0070CC] dark:bg-white/[0.08] dark:text-zinc-300">
                      {isOwner ? 'Pastor (Owner)' : t(`managers.roles.${b.myRole}`)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                    {ch.address}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 dark:text-zinc-500">
                    <span>
                      {ch.main_worship?.name || 'Main Worship'}:{' '}
                      {t(`days.${ch.main_worship?.day || 'Sunday'}`)}{' '}
                      {ch.main_worship?.time || '09:30'}
                    </span>
                    <span>•</span>
                    <span>
                      {t('church.otherWorshipsCount', {
                        count: ch.other_worships?.length || 0,
                      })}
                    </span>
                    <span>•</span>
                    <span>
                      {t('church.membersCount', { count: b.members.length })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {ch.maps_link && (
                  <a
                    href={ch.maps_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="app-btn-secondary h-8 px-3 text-[11px]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#0082E6] dark:text-zinc-300" />
                    <span>{t('common.openMaps')}</span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                )}

                {isOwner && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingChurch(ch);
                        setFormOpen(true);
                      }}
                      className="app-btn-secondary h-8 px-3 text-[11px]"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>{t('common.edit')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/managers/${ch.id}`)}
                      className="app-btn-secondary h-8 px-3 text-[11px]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0082E6] dark:text-white" />
                      <span>{t('church.managersBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeletingChurch(ch);
                        setDeleteConfirmText('');
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-red-500/10 px-3 text-[11px] font-medium text-red-600 dark:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{t('church.deleteChurch')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile Native FAB */}
      <button
        type="button"
        onClick={() => {
          setEditingChurch(null);
          setFormOpen(true);
        }}
        aria-label={t('church.createTitle')}
        className="fixed bottom-16 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#0082E6] text-white shadow-lg transition active:scale-95 dark:bg-white dark:text-black lg:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      <ChurchFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        existingChurch={editingChurch}
      />

      {/* Double Confirmation Delete Modal */}
      {deletingChurch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-2xl dark:bg-[#0A0A0C] dark:ring-1 dark:ring-white/10 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-red-600 dark:text-red-400 sm:text-base">
                {t('church.deleteConfirmTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setDeletingChurch(null)}
                className="rounded-full p-1.5 text-slate-400 dark:text-zinc-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-zinc-300 sm:text-sm">
              {t('church.deleteConfirmDesc', { name: deletingChurch.name })}
            </p>
            <form onSubmit={handleConfirmDelete} className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={deletingChurch.name}
                className="app-input"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingChurch(null)}
                  className="app-btn-secondary h-9 px-3.5 text-xs"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={
                    deletingBusy ||
                    deleteConfirmText.trim() !== deletingChurch.name.trim()
                  }
                  className="h-9 rounded-full bg-red-600 px-4 text-xs font-semibold text-white disabled:opacity-40"
                >
                  {deletingBusy ? t('common.loading') : t('church.deleteChurch')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
