import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type {
  AttendanceSession,
  ChurchDataBundle,
  HouseVisit,
  Offering,
} from '../types';
import { formatINR } from '../utils/helpers';

export interface ReportSummary {
  churchLabel: string;
  addressLabel: string;
  pastorName: string;
  startDate: string;
  endDate: string;
  includeOfferings: boolean;
  mainServicesCount: number;
  mainAvgAttendance: number;
  otherWorships: { name: string; count: number; avgAttendance: number }[];
  totalVisits: number;
  visitsByPurpose: Record<string, number>;
  absenteeFollowupsCount: number;
  newVisitorsList: { date: string; worshipName: string; churchName: string; count: number; notes: string }[];
  confirmedOfferingsTotal: number;
  offeringsByFund: Record<string, number>;
  filteredSessions: (AttendanceSession & { churchName: string })[];
  filteredVisits: (HouseVisit & { churchName: string })[];
  filteredOfferings: (Offering & { churchName: string })[];
}

export function buildReportSummary(params: {
  bundles: ChurchDataBundle[];
  selectedChurchId: string;
  pastorName: string;
  startDate: string;
  endDate: string;
  includeOfferings: boolean;
}): ReportSummary {
  const scoped =
    params.selectedChurchId === 'all'
      ? params.bundles
      : params.bundles.filter((b) => b.church.id === params.selectedChurchId);

  const churchLabel =
    scoped.length === 1
      ? scoped[0].church.name
      : `All Churches (${scoped.length})`;
  const addressLabel =
    scoped.length === 1
      ? scoped[0].church.address
      : scoped.map((b) => b.church.name).join(', ');

  const filteredSessions: (AttendanceSession & { churchName: string })[] = [];
  const filteredVisits: (HouseVisit & { churchName: string })[] = [];
  const filteredOfferings: (Offering & { churchName: string })[] = [];

  for (const b of scoped) {
    for (const s of b.sessions) {
      if (s.date >= params.startDate && s.date <= params.endDate) {
        filteredSessions.push({ ...s, churchName: b.church.name });
      }
    }
    for (const v of b.visits) {
      if (v.visit_date >= params.startDate && v.visit_date <= params.endDate) {
        filteredVisits.push({ ...v, churchName: b.church.name });
      }
    }
    if (params.includeOfferings && (b.myRole === 'Owner' || b.myPermissions.can_view_offerings)) {
      for (const o of b.offerings) {
        if (
          o.status === 'Confirmed' &&
          o.date >= params.startDate &&
          o.date <= params.endDate
        ) {
          filteredOfferings.push({ ...o, churchName: b.church.name });
        }
      }
    }
  }

  filteredSessions.sort((a, b) => b.date.localeCompare(a.date));
  filteredVisits.sort((a, b) => b.visit_date.localeCompare(a.visit_date));
  filteredOfferings.sort((a, b) => b.date.localeCompare(a.date));

  const mainSessions = filteredSessions.filter((s) => s.is_main_worship);
  const mainServicesCount = mainSessions.length;
  const mainAvgAttendance =
    mainServicesCount > 0
      ? Math.round(
          mainSessions.reduce((acc, s) => acc + s.total_headcount, 0) / mainServicesCount
        )
      : 0;

  const otherMap = new Map<string, { count: number; total: number }>();
  for (const s of filteredSessions.filter((s) => !s.is_main_worship)) {
    const prev = otherMap.get(s.worship_name) || { count: 0, total: 0 };
    otherMap.set(s.worship_name, {
      count: prev.count + 1,
      total: prev.total + s.total_headcount,
    });
  }
  const otherWorships = Array.from(otherMap.entries()).map(([name, stats]) => ({
    name,
    count: stats.count,
    avgAttendance: stats.count > 0 ? Math.round(stats.total / stats.count) : 0,
  }));

  const visitsByPurpose: Record<string, number> = {};
  let absenteeFollowupsCount = 0;
  for (const v of filteredVisits) {
    visitsByPurpose[v.purpose] = (visitsByPurpose[v.purpose] || 0) + 1;
    if (v.purpose === 'Absentee Follow-up') absenteeFollowupsCount++;
  }

  const newVisitorsList = filteredSessions
    .filter((s) => s.visitors_count > 0 || s.visitor_notes.trim().length > 0)
    .map((s) => ({
      date: s.date,
      worshipName: s.worship_name,
      churchName: s.churchName,
      count: s.visitors_count,
      notes: s.visitor_notes,
    }));

  const offeringsByFund: Record<string, number> = {};
  let confirmedOfferingsTotal = 0;
  for (const o of filteredOfferings) {
    const label =
      o.fund_category === 'Custom' && o.custom_fund_name
        ? o.custom_fund_name
        : o.fund_category;
    offeringsByFund[label] = (offeringsByFund[label] || 0) + o.amount;
    confirmedOfferingsTotal += o.amount;
  }

  return {
    churchLabel,
    addressLabel,
    pastorName: params.pastorName,
    startDate: params.startDate,
    endDate: params.endDate,
    includeOfferings: params.includeOfferings,
    mainServicesCount,
    mainAvgAttendance,
    otherWorships,
    totalVisits: filteredVisits.length,
    visitsByPurpose,
    absenteeFollowupsCount,
    newVisitorsList,
    confirmedOfferingsTotal,
    offeringsByFund,
    filteredSessions,
    filteredVisits,
    filteredOfferings,
  };
}

export function exportReportPDF(report: ReportSummary): void {
  const doc = new jsPDF();
  doc.setFillColor(19, 78, 74); // Deep Teal #134E4A
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Ministry Care — Pastoral Ministry Report', 14, 14);
  doc.setFontSize(10);
  doc.text(`Pastor: ${report.pastorName} | Period: ${report.startDate} to ${report.endDate}`, 14, 21);
  doc.text(`Church: ${report.churchLabel}`, 14, 27);

  doc.setTextColor(15, 23, 42);
  let y = 40;
  doc.setFontSize(11);
  doc.text(`Address: ${report.addressLabel || '-'}`, 14, y);
  y += 8;

  const kpiRows: string[][] = [
    ['Main Worship Services', `${report.mainServicesCount} (Avg Attendance: ${report.mainAvgAttendance})`],
    ['House Visits Completed', `${report.totalVisits} (Absentee Follow-ups: ${report.absenteeFollowupsCount})`],
    ['New Visitors Recorded', `${report.newVisitorsList.reduce((a, v) => a + v.count, 0)}`],
  ];
  if (report.includeOfferings) {
    kpiRows.push([
      'Confirmed Offerings Total',
      `INR ${new Intl.NumberFormat('en-IN').format(Math.round(report.confirmedOfferingsTotal))}`,
    ]);
  }

  autoTable(doc, {
    startY: y,
    head: [['Ministry Metric', 'Summary']],
    body: kpiRows,
    headStyles: { fillColor: [15, 118, 110] },
    theme: 'grid',
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 10 : y + 40;

  if (report.filteredSessions.length > 0) {
    doc.setFontSize(12);
    doc.text('Worship Attendance Sessions', 14, y);
    autoTable(doc, {
      startY: y + 3,
      head: [['Date', 'Church', 'Worship', 'Adults', 'Children', 'Visitors', 'Total']],
      body: report.filteredSessions.map((s) => [
        s.date,
        s.churchName,
        s.worship_name + (s.is_main_worship ? ' (Main)' : ''),
        String(s.adults_count),
        String(s.children_count),
        String(s.visitors_count),
        String(s.total_headcount),
      ]),
      headStyles: { fillColor: [15, 118, 110] },
      styles: { fontSize: 9 },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  if (report.filteredVisits.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(12);
    doc.text('House Visits', 14, y);
    autoTable(doc, {
      startY: y + 3,
      head: [['Date', 'Church', 'Member', 'Purpose', 'Notes']],
      body: report.filteredVisits.map((v) => [
        v.visit_date,
        v.churchName,
        v.member_name,
        v.purpose,
        v.notes || '-',
      ]),
      headStyles: { fillColor: [15, 118, 110] },
      styles: { fontSize: 9 },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  if (report.includeOfferings && report.filteredOfferings.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(12);
    doc.text('Confirmed Offerings', 14, y);
    autoTable(doc, {
      startY: y + 3,
      head: [['Date', 'Church', 'Type', 'Fund', 'Mode', 'Amount (INR)']],
      body: report.filteredOfferings.map((o) => [
        o.date,
        o.churchName,
        o.entry_type,
        o.fund_category === 'Custom' && o.custom_fund_name ? o.custom_fund_name : o.fund_category,
        o.payment_mode,
        new Intl.NumberFormat('en-IN').format(Math.round(o.amount)),
      ]),
      headStyles: { fillColor: [15, 118, 110] },
      styles: { fontSize: 9 },
    });
  }

  doc.save(`MinistryCare_Report_${report.startDate}_to_${report.endDate}.pdf`);
}

export function exportReportExcel(report: ReportSummary): void {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['Ministry Care Report'],
    ['Pastor', report.pastorName],
    ['Church', report.churchLabel],
    ['Address', report.addressLabel],
    ['Period', `${report.startDate} to ${report.endDate}`],
    [],
    ['Metric', 'Value'],
    ['Main Worship Services', report.mainServicesCount],
    ['Main Worship Avg Attendance', report.mainAvgAttendance],
    ['Total House Visits', report.totalVisits],
    ['Absentee Follow-ups', report.absenteeFollowupsCount],
    ['New Visitors', report.newVisitorsList.reduce((a, v) => a + v.count, 0)],
  ];
  if (report.includeOfferings) {
    summaryRows.push(['Confirmed Offerings Total (INR)', report.confirmedOfferingsTotal]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Summary');

  const attRows = report.filteredSessions.map((s) => ({
    Date: s.date,
    Church: s.churchName,
    Worship: s.worship_name,
    Is_Main_Worship: s.is_main_worship ? 'Yes' : 'No',
    Adults: s.adults_count,
    Children: s.children_count,
    Visitors: s.visitors_count,
    Total_Headcount: s.total_headcount,
    Visitor_Notes: s.visitor_notes,
    Logged_By: s.logged_by_name,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(attRows.length ? attRows : [{ Info: 'No sessions' }]),
    'Attendance'
  );

  const visitRows = report.filteredVisits.map((v) => ({
    Date: v.visit_date,
    Church: v.churchName,
    Member: v.member_name,
    Purpose: v.purpose,
    Notes: v.notes,
    Next_Followup: v.next_followup_date,
    Logged_By: v.logged_by_name,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(visitRows.length ? visitRows : [{ Info: 'No visits' }]),
    'House Visits'
  );

  if (report.includeOfferings) {
    const offRows = report.filteredOfferings.map((o) => ({
      Date: o.date,
      Church: o.churchName,
      Entry_Type: o.entry_type,
      Fund:
        o.fund_category === 'Custom' && o.custom_fund_name
          ? o.custom_fund_name
          : o.fund_category,
      Amount: o.amount,
      Payment_Mode: o.payment_mode,
      Entered_By: o.entered_by_name,
      Notes: o.notes,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(offRows.length ? offRows : [{ Info: 'No offerings' }]),
      'Offerings'
    );
  }

  XLSX.writeFile(wb, `MinistryCare_Report_${report.startDate}_to_${report.endDate}.xlsx`);
}

export function formatWhatsAppReportText(report: ReportSummary): string {
  const lines = [
    `*Ministry Care — Ministry Report*`,
    `Church: ${report.churchLabel}`,
    `Pastor: ${report.pastorName}`,
    `Period: ${report.startDate} to ${report.endDate}`,
    ``,
    `• Main Worship: ${report.mainServicesCount} services (Avg ${report.mainAvgAttendance})`,
  ];

  for (const ow of report.otherWorships) {
    lines.push(`• ${ow.name}: ${ow.count} services (Avg ${ow.avgAttendance})`);
  }

  lines.push(`• House Visits: ${report.totalVisits} (Follow-ups: ${report.absenteeFollowupsCount})`);
  lines.push(
    `• New Visitors: ${report.newVisitorsList.reduce((a, v) => a + v.count, 0)}`
  );

  if (report.includeOfferings) {
    lines.push(`• Confirmed Offerings: ${formatINR(report.confirmedOfferingsTotal)}`);
  }

  return lines.join('\n');
}
