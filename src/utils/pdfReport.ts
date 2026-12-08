import { jsPDF } from 'jspdf';
import type {
  PlantProfile,
  ReportPeriod,
  ReportSummaryPoint,
  SavedHealthReport,
  SensorReadings,
} from '../types/agrosmart';

export function buildPeriodTrendPoints(
  period: ReportPeriod,
  sensors: SensorReadings,
  healthTotal: number
): ReportSummaryPoint[] {
  const labels =
    period === '24h'
      ? ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now']
      : period === '7d'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today']
      : period === 'monthly'
      ? ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Day 25', 'Day 28', 'Day 30']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const amplitude = period === 'yearly' ? 7 : period === 'monthly' ? 5.5 : 4;
  return labels.map((label, idx) => {
    const wave = Math.sin(idx * 0.95 + (period === 'yearly' ? 0.6 : 0)) * amplitude;
    const drift = (idx / Math.max(1, labels.length - 1) - 0.5) * 4;
    return {
      label,
      moisture: Math.max(12, Math.min(98, Math.round(sensors.moisture + drift + wave * 0.7))),
      health: Math.max(38, Math.min(100, Math.round(healthTotal + drift * 0.8 + wave * 0.55))),
    };
  });
}

export function createReportSnapshotPayload(params: {
  plant: PlantProfile;
  period: ReportPeriod;
  sensors: SensorReadings;
  healthMetrics: {
    total: number;
    moisture: number;
    lux: number;
    temp: number;
    humidity: number;
    ph: number;
  };
  gradeLabel: string;
  litersSaved: number;
}) {
  const { plant, period, sensors, healthMetrics, gradeLabel, litersSaved } = params;
  const periodHeading =
    period === '24h'
      ? '24-Hour'
      : period === '7d'
      ? '7-Day'
      : period === 'monthly'
      ? 'Monthly'
      : 'Yearly';

  return {
    title: `${plant.name} — ${periodHeading} Plant Health Report`,
    plantName: plant.name,
    scientific: plant.scientific,
    period,
    healthScore: healthMetrics.total,
    grade: gradeLabel,
    sensors: { ...sensors },
    factorScores: {
      moisture: healthMetrics.moisture,
      lux: healthMetrics.lux,
      temp: healthMetrics.temp,
      humidity: healthMetrics.humidity,
      ph: healthMetrics.ph,
    },
    litersSaved: Number(litersSaved.toFixed(1)),
    chartPoints: buildPeriodTrendPoints(period, sensors, healthMetrics.total),
  };
}

export function downloadHealthReportPdf(
  report: Pick<
    SavedHealthReport,
    | 'title'
    | 'plantName'
    | 'scientific'
    | 'period'
    | 'healthScore'
    | 'grade'
    | 'sensors'
    | 'factorScores'
    | 'litersSaved'
    | 'chartPoints'
  > & { createdAt?: string; ownerName?: string; ownerPhone?: string }
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const generatedAt = report.createdAt ? new Date(report.createdAt) : new Date();

  // Header Banner
  doc.setFillColor(10, 15, 13);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(16, 185, 129);
  doc.setFontSize(18);
  doc.text('AGROSMART V2.5', 14, 15);
  doc.setTextColor(226, 232, 240);
  doc.setFontSize(10);
  doc.text('Smart Plant Requirement Detection System — Official Botanical Health Report', 14, 22);
  doc.text(`Generated: ${generatedAt.toLocaleString()}`, 14, 28);

  // Plant & Account Summary
  let y = 44;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.text(report.title, 14, y);
  y += 7;

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Plant: ${report.plantName} (${report.scientific || 'Botanical Profile'})   |   Period: ${report.period.toUpperCase()}`,
    14,
    y
  );
  y += 6;
  if (report.ownerName || report.ownerPhone) {
    doc.text(
      `Account Holder: ${report.ownerName || 'AGROSMART User'}${report.ownerPhone ? `   |   Mobile: ${report.ownerPhone}` : ''}`,
      14,
      y
    );
    y += 7;
  }

  // Score Box
  doc.setDrawColor(16, 185, 129);
  doc.setFillColor(240, 253, 244);
  doc.roundedRect(14, y, 182, 24, 3, 3, 'FD');
  doc.setTextColor(6, 95, 70);
  doc.setFontSize(13);
  doc.text(`Overall Health Index: ${report.healthScore} / 100  (${report.grade})`, 20, y + 10);
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.text(`Freshwater Saved via Precision Pulse Irrigation: ${report.litersSaved.toFixed(1)} L`, 20, y + 18);
  y += 33;

  // Sensor Snapshot Table
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Environmental Sensor Telemetry & Weighted Scores', 14, y);
  y += 6;

  const rows: Array<[string, string, string]> = [
    ['Soil Moisture (Weight 30%)', `${report.sensors.moisture.toFixed(1)}%`, `${report.factorScores.moisture}%`],
    ['Sunlight Intensity (Weight 25%)', `${Math.round(report.sensors.lux).toLocaleString()} Lux`, `${report.factorScores.lux}%`],
    ['Ambient Temperature (Weight 20%)', `${report.sensors.temp.toFixed(1)} C`, `${report.factorScores.temp}%`],
    ['Air Humidity (Weight 15%)', `${report.sensors.humidity.toFixed(0)}%`, `${report.factorScores.humidity}%`],
    ['Soil pH (Weight 10%)', report.sensors.ph.toFixed(1), `${report.factorScores.ph}%`],
    ['Soil Electrical Conductivity (EC)', `${report.sensors.ec.toFixed(1)} mS/cm`, 'Monitored'],
  ];

  doc.setFontSize(10);
  rows.forEach(([metric, reading, score], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y - 4, 182, 8, 'F');
    }
    doc.setTextColor(30, 41, 59);
    doc.text(metric, 17, y + 1);
    doc.text(reading, 112, y + 1);
    doc.setTextColor(5, 150, 105);
    doc.text(score, 172, y + 1);
    y += 8;
  });

  // Trend Summary Table
  if (report.chartPoints && report.chartPoints.length > 0) {
    y += 6;
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(`${report.period.toUpperCase()} Health & Moisture Breakdown`, 14, y);
    y += 6;

    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text('Interval', 17, y);
    doc.text('Health Score', 85, y);
    doc.text('Soil Moisture', 145, y);
    y += 5;

    report.chartPoints.forEach((pt, idx) => {
      if (y > 272) return;
      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, y - 3.5, 182, 7, 'F');
      }
      doc.setTextColor(30, 41, 59);
      doc.text(pt.label, 17, y + 1);
      doc.text(`${pt.health} / 100`, 85, y + 1);
      doc.text(`${pt.moisture}%`, 145, y + 1);
      y += 7;
    });
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('PM SHRI Kendriya Vidyalaya Ambernath — AGROSMART V2.5 · kvambagrosmart.netlify.app@gmail.com', 14, 287);

  const safeSlug = report.plantName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plant';
  doc.save(`agrosmart-${safeSlug}-${report.period}-report.pdf`);
}
