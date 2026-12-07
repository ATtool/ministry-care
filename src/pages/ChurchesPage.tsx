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

      {/* Quick Action Bar */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate('/transfer?mode=import')}
          className="app-section flex flex-col items-center justify-center gap-1.5 border-cyan-200/80 px-2 py-3 text-center transition active:scale-95 dark:border-[#06B6D4]/35 dark:shadow-[0_0_15px_-4px_rgba(6,182,212,0.28)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/12 text-[#0082E6] dark:bg-[#06B6D4]/20 dark:text-[#2DD4BF] dark:ring-1 dark:ring-[#06B6D4]/40">
            <Download className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-semibold leading-tight text-slate-700 dark:text-slate-200">
            {t('church.importBtn')}
          </span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/transfer')}
          className="app-section flex flex-col items-center justify-center gap-1.5 border-blue-200/80 px-2 py-3 text-center transition active:scale-95 dark:border-[#3B82F6]/35 dark:shadow-[0_0_15px_-4px_rgba(59,130,246,0.28)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/12 text-[#0082E6] dark:bg-[#2563EB]/25 dark:text-[#60A5FA] dark:ring-1 dark:ring-[#3B82F6]/40">
            <ArrowRightLeft className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-semibold leading-tight text-slate-700 dark:text-slate-200">
            {t('church.transferBtn')}
          </span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/past-churches')}
          className="app-section flex flex-col items-center justify-center gap-1.5 border-amber-200/80 px-2 py-3 text-center transition active:scale-95 dark:border-[#F59E0B]/35 dark:shadow-[0_0_15px_-4px_rgba(245,158,11,0.28)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-600 dark:bg-[#D97706]/25 dark:text-[#FCD34D] dark:ring-1 dark:ring-[#F59E0B]/40">
            <Archive className="h-4 w-4" />
          </span>
          <span className="text-[11px] font-semibold leading-tight text-slate-700 dark:text-slate-200">
            {t('church.pastArchiveBtn')}
          </span>
        </button>
      </div>

      {/* Live Churches Clean List */}
      <div className="space-y-2.5">
        {bundles.map((b) => {
          const ch = b.church;
          const isOwner = b.myRole === 'Owner';
          return (
            <div key={ch.id} className="app-section neon-glow-cyan px-4 py-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                      {ch.name}
                    </h2>
                    <span className="rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                      {isOwner ? 'Pastor (Owner)' : t(`managers.roles.${b.myRole}`)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                    {ch.address}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 dark:text-[#94A3B8]">
                    <span className="text-emerald-700 dark:text-[#4ADE80]">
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
                    <span className="font-semibold text-[#0082E6] dark:text-[#06B6D4]">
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
                    <MapPin className="h-3.5 w-3.5 text-[#0082E6] dark:text-[#06B6D4]" />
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
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0082E6] dark:text-[#2DD4BF]" />
                      <span>{t('church.managersBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeletingChurch(ch);
                        setDeleteConfirmText('');
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-3 text-[11px] font-semibold text-red-600 dark:bg-[#DC2626]/20 dark:text-[#F87171]"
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

      {/* Mobile Native Neon-Cyan FAB */}
      <button
        type="button"
        onClick={() => {
          setEditingChurch(null);
          setFormOpen(true);
        }}
        aria-label={t('church.createTitle')}
        className="app-fab lg:hidden"
      >
        <Plus className="h-6 w-6" strokeWidth={2.5} />
      </button>

      <ChurchFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        existingChurch={editingChurch}
      />

      {/* Double Confirmation Delete Modal */}
      {deletingChurch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-4">
          <div className="app-modal-panel neon-glow-red max-w-md p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-red-600 dark:text-[#F87171] sm:text-base">
                {t('church.deleteConfirmTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setDeletingChurch(null)}
                className="rounded-full p-1.5 text-slate-400 dark:text-[#94A3B8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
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
