import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Bell,
  Cake,
  CalendarCheck,
  Eye,
  EyeOff,
  Gem,
  HeartHandshake,
  IndianRupee,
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
  currentMonthISO,
  formatINR,
  getUpcomingSpecialDays,
  makeWhatsAppLink,
} from '../utils/helpers';

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bundles, selectedChurchId, hideAmounts, setHideAmounts } = useApp();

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

  const canViewOfferings = useMemo(
    () =>
      scopedBundles.some(
        (b) => b.myRole === 'Owner' || b.myPermissions.can_view_offerings
      ),
    [scopedBundles]
  );

  const currentMonthOfferingTotal = useMemo(() => {
    const monthPrefix = currentMonthISO();
    let total = 0;
    for (const b of scopedBundles) {
      if (b.myRole !== 'Owner' && !b.myPermissions.can_view_offerings) continue;
      for (const o of b.offerings) {
        if (
          o.status === 'Confirmed' &&
          o.date.startsWith(monthPrefix) &&
          (o.entry_type === 'Weekly Offering' || o.entry_type === 'Monthly Summary')
        ) {
          total += o.amount;
        }
      }
    }
    return total;
  }, [scopedBundles]);

  return (
    <div className="space-y-5">
      <ChurchSelectorBar />

      {/* 1. Pending Manager Approvals Widget (Pastor Only, Hidden when 0) */}
      {pendingApprovalsCount > 0 && (
        <button
          type="button"
          onClick={() => navigate('/approvals')}
          className="flex w-full items-center justify-between rounded-2xl border border-amber-500/40 bg-amber-500/15 p-4 text-left transition hover:bg-amber-500/20"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {t('home.pendingApprovalsTitle')}
              </p>
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                {t('home.changesWaiting', { count: pendingApprovalsCount })}
              </p>
            </div>
          </div>
          <span className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950">
            {t('home.reviewNow')}
          </span>
        </button>
      )}

      {/* Multi-column KPI grid on desktop */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 3. Main Worship Attendance & Absentee Alerts Widget (Strictly Main Worship Only) */}
        <div
          onClick={() => navigate('/attendance?tab=alerts')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigate('/attendance?tab=alerts');
          }}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-500/40 dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
                <CalendarCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('home.mainWorshipTitle')}
                </h2>
                <p className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                  {t('home.mainWorshipOnlyNote')}
                </p>
              </div>
            </div>
          </div>

          {!mainAttendanceStats.hasMainSession ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('home.noMainSessionYet')}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  {t('home.lastMainAttended')}
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                  {mainAttendanceStats.totalLastAttended}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {t('home.lastWorshipAbsent')}
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {mainAttendanceStats.totalLastAbsent}
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                <p className="flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3" />
                  {t('home.twoWeekYellow')}
                </p>
                <p className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-300">
                  {mainAttendanceStats.totalYellow}
                </p>
              </div>
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
                <p className="flex items-center gap-1 text-[11px] font-medium text-red-700 dark:text-red-300">
                  <ShieldAlert className="h-3 w-3" />
                  {t('home.threeWeekRed')}
                </p>
                <p className="mt-1 text-2xl font-bold text-red-700 dark:text-red-300">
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
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-500/40 dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('home.visitReminderTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                {t('home.dueSoon')}
              </p>
              <p className="mt-1 text-3xl font-bold text-amber-700 dark:text-amber-300">
                {visitStats.dueSoon}
              </p>
            </div>
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5">
              <p className="text-xs font-medium text-red-700 dark:text-red-300">
                {t('home.overdue')}
              </p>
              <p className="mt-1 text-3xl font-bold text-red-700 dark:text-red-300">
                {visitStats.overdue}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Monthly Offering Snapshot Widget (Hidden for managers without can_view_offerings) */}
      {canViewOfferings && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
          <button
            type="button"
            onClick={() => navigate('/offerings')}
            className="flex flex-1 items-center gap-3 text-left"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <IndianRupee className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('home.monthlyOfferingTitle')} — {t('home.confirmedThisMonth')}
              </p>
              <p className="mt-0.5 text-2xl font-bold text-slate-900 dark:text-white">
                {hideAmounts ? '₹ •••••' : formatINR(currentMonthOfferingTotal)}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setHideAmounts(!hideAmounts)}
            aria-label={hideAmounts ? t('home.showAmount') : t('home.hideAmount')}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {hideAmounts ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
          </button>
        </div>
      )}

      {/* 2. Special Days Widget (Today & Next 7 Days) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
              <Cake className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('home.specialDaysTitle')}
            </h2>
          </div>
        </div>

        {specialDays.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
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
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={item.member.name} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {item.member.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400">
                          {item.type === 'birthday' ? (
                            <Cake className="h-3.5 w-3.5" />
                          ) : (
                            <Gem className="h-3.5 w-3.5" />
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
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600/15 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-600/25 dark:text-emerald-300"
                    >
                      <MessageCircle className="h-4 w-4" />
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
