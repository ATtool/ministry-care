import React, { useState } from 'react';
import {
  Archive,
  ArrowRightLeft,
  Building2,
  CalendarCheck,
  Download,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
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
    <div className="space-y-3.5 lg:space-y-4">
      <div className="hidden items-center justify-between gap-2 lg:flex">
        <h1 className="text-lg font-bold text-[#0F1E2E] dark:text-[#F8FAFC]">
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

      {/* 2-Box-Per-Row Soft Grid Quick Actions */}
      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => navigate('/transfer?mode=import')}
          className="app-frost-card flex items-center gap-3 p-3.5 text-left transition active:scale-[0.98]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0F1E2E]/10 text-[#0F1E2E]">
            <Download className="h-4 w-4" />
          </span>
          <span className="text-xs font-bold leading-tight text-[#0F1E2E] sm:text-sm">
            {t('church.importBtn')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/transfer')}
          className="app-section flex items-center gap-3 p-3.5 text-left transition active:scale-[0.98]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]">
            <ArrowRightLeft className="h-4 w-4" />
          </span>
          <span className="text-xs font-bold leading-tight text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
            {t('church.transferBtn')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/past-churches')}
          className="app-section flex items-center gap-3 p-3.5 text-left transition active:scale-[0.98]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F59E0B]/15 text-[#D97706] dark:text-[#FBBF24]">
            <Archive className="h-4 w-4" />
          </span>
          <span className="text-xs font-bold leading-tight text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-sm">
            {t('church.pastArchiveBtn')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingChurch(null);
            setFormOpen(true);
          }}
          className="app-lavender-card flex items-center gap-3 p-3.5 text-left transition active:scale-[0.98]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0F1E2E]/10 text-[#0F1E2E]">
            <Plus className="h-4 w-4" />
          </span>
          <span className="text-xs font-bold leading-tight text-[#0F1E2E] sm:text-sm">
            {t('church.createTitle')}
          </span>
        </button>
      </div>

      {/* Live Churches Clean Soft-Box Cards */}
      <div className="space-y-3.5">
        {bundles.map((b) => {
          const ch = b.church;
          const isOwner = b.myRole === 'Owner';
          const totalServicesCount = 1 + (ch.other_worships?.length || 0);
          return (
            <div key={ch.id} className="app-section space-y-3.5 p-4 sm:p-5">
              {/* Top Church Header with Profile Photo */}
              <div className="flex items-start gap-3.5">
                {ch.photo_url ? (
                  <img
                    src={ch.photo_url}
                    alt={ch.name}
                    className="h-16 w-16 shrink-0 rounded-[20px] border border-slate-200/80 object-cover shadow-sm dark:border-white/20 sm:h-20 sm:w-20"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] border border-slate-200/80 bg-gradient-to-br from-[#E2E8F0] to-[#CBD5E1] text-[#0F1E2E] dark:border-[rgba(148,179,204,0.2)] dark:from-[#223A4E] dark:to-[#162A3A] dark:text-[#7DD3FC] sm:h-20 sm:w-20">
                    <Building2 className="h-7 w-7" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[#0F1E2E] dark:text-[#F8FAFC] sm:text-lg">
                      {ch.name}
                    </h2>
                    <span className="rounded-full bg-[#DCE4EC] px-2.5 py-0.5 text-[10px] font-bold text-[#0F1E2E]">
                      {isOwner ? 'Pastor (Owner)' : t(`managers.roles.${b.myRole}`)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-[#94AFC4]">
                    {ch.address}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#0284C7] dark:text-[#7DD3FC]">
                    <span>
                      ★ {ch.main_worship?.name || 'Main Worship'}:{' '}
                      {t(`days.${ch.main_worship?.day || 'Sunday'}`)}{' '}
                      {ch.main_worship?.time || '09:30'}
                    </span>
                    {ch.other_worships && ch.other_worships.length > 0 && (
                      <>
                        <span className="text-slate-400 dark:text-[#7C96AB]">•</span>
                        <span className="text-slate-600 dark:text-[#94AFC4]">
                          {ch.other_worships.map((w) => w.name).join(', ')}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* 2-Box-Per-Row Church Highlights (Members & Services) */}
              <div className="grid grid-cols-2 gap-3.5">
                <div className="app-frost-card rounded-[20px] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#475569]">
                      {t('nav.members')}
                    </span>
                    <Users className="h-3.5 w-3.5 text-[#0F1E2E]" />
                  </div>
                  <p className="mt-1 text-xl font-bold text-[#0F1E2E]">
                    {b.members.length}
                  </p>
                </div>

                <div className="app-subcard rounded-[20px] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-[#94AFC4]">
                      {t('church.servicesTile')}
                    </span>
                    <CalendarCheck className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#7DD3FC]" />
                  </div>
                  <p className="mt-1 text-xl font-bold text-[#0F1E2E] dark:text-[#F8FAFC]">
                    {totalServicesCount}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-[#94AFC4]">
                    {t('church.otherWorshipsCount', {
                      count: ch.other_worships?.length || 0,
                    })}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2">
                {ch.maps_link && (
                  <a
                    href={ch.maps_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="app-btn-secondary h-8 px-3 text-[11px]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#7DD3FC]" />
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
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#7DD3FC]" />
                      <span>{t('church.managersBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeletingChurch(ch);
                        setDeleteConfirmText('');
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#EF4444]/30 bg-red-500/10 px-3 text-[11px] font-semibold text-red-600 dark:bg-[#EF4444]/15 dark:text-[#FCA5A5]"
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

      {/* Mobile Floating Action Button */}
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
          <div className="app-modal-panel max-w-md p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-red-600 dark:text-[#FCA5A5] sm:text-base">
                {t('church.deleteConfirmTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setDeletingChurch(null)}
                className="rounded-full p-1.5 text-slate-400 dark:text-[#94AFC4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-[#94AFC4] sm:text-sm">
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
