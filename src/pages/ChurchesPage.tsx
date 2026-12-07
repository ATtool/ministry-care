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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          {t('church.manageTitle')}
        </h1>
        <button
          type="button"
          onClick={() => {
            setEditingChurch(null);
            setFormOpen(true);
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950"
        >
          <Plus className="h-4 w-4" />
          <span>{t('church.createTitle')}</span>
        </button>
      </div>

      {/* Top Action Buttons */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => navigate('/transfer?mode=import')}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"
        >
          <Download className="h-4 w-4" />
          <span>{t('church.importBtn')}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/transfer')}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-teal-500/30 bg-teal-500/10 px-4 py-2.5 text-xs font-semibold text-teal-700 hover:bg-teal-500/20 dark:text-teal-300"
        >
          <ArrowRightLeft className="h-4 w-4" />
          <span>{t('church.transferBtn')}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/past-churches')}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200"
        >
          <Archive className="h-4 w-4" />
          <span>{t('church.pastArchiveBtn')}</span>
        </button>
      </div>

      {/* Live Churches List */}
      <div className="space-y-3">
        {bundles.map((b) => {
          const ch = b.church;
          const isOwner = b.myRole === 'Owner';
          return (
            <div
              key={ch.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {ch.name}
                    </h2>
                    <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                      {isOwner ? 'Pastor (Owner)' : t(`managers.roles.${b.myRole}`)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {ch.address}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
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

              <div className="mt-4 flex flex-wrap gap-2">
                {ch.maps_link && (
                  <a
                    href={ch.maps_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600/15 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600/25 dark:text-blue-300"
                  >
                    <MapPin className="h-4 w-4" />
                    <span>{t('common.openMaps')}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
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
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-4 w-4" />
                      <span>{t('common.edit')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/managers/${ch.id}`)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600/15 px-3.5 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-600/25 dark:text-teal-300"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>{t('church.managersBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeletingChurch(ch);
                        setDeleteConfirmText('');
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-red-600/15 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-600/25 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>{t('church.deleteChurch')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ChurchFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        existingChurch={editingChurch}
      />

      {/* Double Confirmation Delete Modal */}
      {deletingChurch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-red-600 dark:text-red-400">
                {t('church.deleteConfirmTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setDeletingChurch(null)}
                className="rounded-lg p-1.5 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {t('church.deleteConfirmDesc', { name: deletingChurch.name })}
            </p>
            <form onSubmit={handleConfirmDelete} className="mt-4 space-y-4">
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={deletingChurch.name}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingChurch(null)}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={
                    deletingBusy ||
                    deleteConfirmText.trim() !== deletingChurch.name.trim()
                  }
                  className="min-h-[42px] rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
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
