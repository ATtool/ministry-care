import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Bell,
  Cake,
  CalendarCheck,
  Gem,
  HeartHandshake,
  MessageCircle,
  ShieldAlert,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import { ChurchSelectorBar } from '../components/ChurchSelectorBar';
import { Avatar } from '../components/Avatar';
import {
  computeAbsenteeAlerts,
  computeVisitReminders,
  getUpcomingSpecialDays,
  makeWhatsAppLink,
} from '../utils/helpers';

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles, selectedChurchId } = useApp();

  const scopedBundles = useMemo(() => {
    if (selectedChurchId === 'all') return bundles;
    return bundles.filter((b) => b.church.id === selectedChurchId);
  }, [bundles, selectedChurchId]);

  const pendingApprovalsCount = useMemo(() => {
    return scopedBundles
      .filter((b) => b.myRole === 'Owner')
      .reduce(
        (acc, b) =>
          acc + b.pendingChanges.filter((p) => p.status === 'pending').length,
        0
      );
  }, [scopedBundles]);

  const specialDays = useMemo(() => {
    const allMembers = scopedBundles.flatMap((b) =>
      b.members.map((m) => ({
        member: m,
        churchId: b.church.id,
        churchName: b.church.name,
      }))
    );
    return getUpcomingSpecialDays(allMembers, 7);
  }, [scopedBundles]);

  // STRICT MAIN WORSHIP ONLY
  const mainAttendanceStats = useMemo(() => {
    let totalLastAttended = 0;
    let totalLastAbsent = 0;
    let totalYellow = 0;
    let totalRed = 0;
    let hasMainSession = false;

    for (const b of scopedBundles) {
      const res = computeAbsenteeAlerts(
        b.members,
        b.sessions,
        b.church.id,
        b.church.name
      );
      if (res.lastMainSession) {
        hasMainSession = true;
        totalLastAttended += res.lastMainAttended;
        totalLastAbsent += res.lastMainAbsentCount;
        totalYellow += res.yellowCount;
        totalRed += res.redCount;
      }
    }

    return {
      hasMainSession,
      totalLastAttended,
      totalLastAbsent,
      totalYellow,
      totalRed,
    };
  }, [scopedBundles]);

  const visitStats = useMemo(() => {
    let overdue = 0;
    let dueSoon = 0;
    for (const b of scopedBundles) {
      const res = computeVisitReminders(b.members, b.church.id, b.church.name);
      overdue += res.overdue.length;
      dueSoon += res.dueSoon.length;
    }
    return { overdue, dueSoon };
  }, [scopedBundles]);

  return (
    <div className="space-y-3 sm:space-y-5">
      <ChurchSelectorBar />

      {/* 1. Pending Manager Approvals Widget (Pastor Only, Hidden when 0) */}
      {pendingApprovalsCount > 0 && (
        <button
          type="button"
          onClick={() => navigate('/approvals')}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 p-3 text-left transition hover:bg-amber-500/20 sm:rounded-2xl sm:p-4"
        >
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-slate-950 sm:h-11 sm:w-11 sm:rounded-xl">
              <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                {t('home.pendingApprovalsTitle')}
              </p>
              <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300 sm:text-xs">
                {t('home.changesWaiting', { count: pendingApprovalsCount })}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs">
            {t('home.reviewNow')}
          </span>
        </button>
      )}

      {/* Multi-column KPI grid on desktop */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
        {/* 3. Main Worship Attendance & Absentee Alerts Widget (Strictly Main Worship Only) */}
        <div
          onClick={() => navigate('/attendance?tab=alerts')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigate('/attendance?tab=alerts');
          }}
          className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-teal-500/40 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-5"
        >
          <div className="mb-2.5 flex items-center justify-between sm:mb-4">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 sm:h-10 sm:w-10 sm:rounded-xl">
                <CalendarCheck className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div>
                <h2 className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                  {t('home.mainWorshipTitle')}
                </h2>
                <p className="text-[10px] font-medium text-teal-700 dark:text-teal-400 sm:text-[11px]">
                  {t('home.mainWorshipOnlyNote')}
                </p>
              </div>
            </div>
          </div>

          {!mainAttendanceStats.hasMainSession ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              {t('home.noMainSessionYet')}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 sm:rounded-xl sm:p-3">
                <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300 sm:text-[11px]">
                  {t('home.lastMainAttended')}
                </p>
                <p className="mt-0.5 text-xl font-bold text-emerald-700 dark:text-emerald-300 sm:mt-1 sm:text-2xl">
                  {mainAttendanceStats.totalLastAttended}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60 sm:rounded-xl sm:p-3">
                <p className="text-[10px] font-medium text-slate-600 dark:text-slate-300 sm:text-[11px]">
                  {t('home.lastWorshipAbsent')}
                </p>
                <p className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white sm:mt-1 sm:text-2xl">
                  {mainAttendanceStats.totalLastAbsent}
                </p>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 sm:rounded-xl sm:p-3">
                <p className="flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-300 sm:text-[11px]">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  <span className="truncate">{t('home.twoWeekYellow')}</span>
                </p>
                <p className="mt-0.5 text-xl font-bold text-amber-700 dark:text-amber-300 sm:mt-1 sm:text-2xl">
                  {mainAttendanceStats.totalYellow}
                </p>
              </div>
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 sm:rounded-xl sm:p-3">
                <p className="flex items-center gap-1 text-[10px] font-medium text-red-700 dark:text-red-300 sm:text-[11px]">
                  <ShieldAlert className="h-3 w-3 shrink-0" />
                  <span className="truncate">{t('home.threeWeekRed')}</span>
                </p>
                <p className="mt-0.5 text-xl font-bold text-red-700 dark:text-red-300 sm:mt-1 sm:text-2xl">
                  {mainAttendanceStats.totalRed}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 4. House Visit Reminder Widget */}
        <div
          onClick={() => navigate('/visits?tab=needs')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigate('/visits?tab=needs');
          }}
          className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-teal-500/40 dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-5"
        >
          <div className="mb-2.5 flex items-center gap-2 sm:mb-4 sm:gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 sm:h-10 sm:w-10 sm:rounded-xl">
              <HeartHandshake className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <h2 className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
              {t('home.visitReminderTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 sm:rounded-xl sm:p-3.5">
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300 sm:text-xs">
                {t('home.dueSoon')}
              </p>
              <p className="mt-0.5 text-2xl font-bold text-amber-700 dark:text-amber-300 sm:mt-1 sm:text-3xl">
                {visitStats.dueSoon}
              </p>
            </div>
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 sm:rounded-xl sm:p-3.5">
              <p className="text-[11px] font-medium text-red-700 dark:text-red-300 sm:text-xs">
                {t('home.overdue')}
              </p>
              <p className="mt-0.5 text-2xl font-bold text-red-700 dark:text-red-300 sm:mt-1 sm:text-3xl">
                {visitStats.overdue}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Special Days Widget (Today & Next 7 Days) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:rounded-2xl sm:p-5">
        <div className="mb-2.5 flex items-center justify-between sm:mb-4">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 sm:h-10 sm:w-10 sm:rounded-xl">
              <Cake className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <h2 className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
              {t('home.specialDaysTitle')}
            </h2>
          </div>
        </div>

        {specialDays.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            {t('home.noSpecialDays')}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {specialDays.map((item) => {
              const phone = item.member.whatsapp || item.member.phone;
              const wishMsg =
                item.type === 'birthday'
                  ? t('home.birthdayWishMsg', { name: item.member.name })
                  : t('home.anniversaryWishMsg', { name: item.member.name });
              return (
                <div
                  key={`${item.member.id}_${item.type}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 sm:gap-3 sm:py-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <Avatar name={item.member.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-sm">
                        {item.member.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 sm:gap-2 sm:text-xs">
                        <span className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400">
                          {item.type === 'birthday' ? (
                            <Cake className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                          ) : (
                            <Gem className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                          )}
                          {item.type === 'birthday'
                            ? t('home.birthday')
                            : t('home.anniversary')}
                        </span>
                        <span>•</span>
                        <span>
                          {item.daysUntil === 0
                            ? t('common.today')
                            : t('common.inDays', { count: item.daysUntil })}{' '}
                          ({item.displayDate})
                        </span>
                        {scopedBundles.length > 1 && (
                          <>
                            <span>•</span>
                            <span>{item.churchName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {phone && (
                    <a
                      href={makeWhatsAppLink(phone, wishMsg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600/15 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-600/25 dark:text-emerald-300 sm:min-h-[38px] sm:gap-1.5 sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs"
                    >
                      <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{t('home.sendWish')}</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
