import { useState } from "react";
import type { UiStrings } from "../data/i18n";
import { HIGH_POTENTIAL_NICHES } from "../data/presets";
import type { Language } from "../types/audio";

interface RevenueViewProps {
  language: Language;
  t: UiStrings;
}

const WATCH_TIME_ROWS = [
  { minutes: 5, labelTr: "5 dakika", labelEn: "5 minutes" },
  { minutes: 15, labelTr: "15 dakika", labelEn: "15 minutes" },
  { minutes: 30, labelTr: "30 dakika", labelEn: "30 minutes" },
  { minutes: 60, labelTr: "1 saat", labelEn: "1 hour" },
  { minutes: 120, labelTr: "2 saat", labelEn: "2 hours" },
  { minutes: 240, labelTr: "4 saat", labelEn: "4 hours" },
  { minutes: 480, labelTr: "8 saat", labelEn: "8 hours" },
];

export function RevenueView({ language, t }: RevenueViewProps) {
  const [monthlyViews, setMonthlyViews] = useState<number>(100000);
  const [rpm, setRpm] = useState<number>(1.5);
  const [avgWatchMin, setAvgWatchMin] = useState<number>(60);

  const estMonthlyRevenue = (monthlyViews / 1000) * rpm;
  const estYearlyRevenue = estMonthlyRevenue * 12;
  const viewsFor4000Hours = Math.ceil((4000 * 60) / Math.max(1, avgWatchMin));

  const formatUsd = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: amount >= 100 ? 0 : 2,
    }).format(amount);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#F1F5F9]">{t.revenueView.title}</h1>
        <p className="text-sm text-[#94A3B8] mt-1 max-w-3xl">
          {t.revenueView.subtitle}
        </p>
      </div>

      {/* Interactive Calculator Panel */}
      <section className="border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Monthly Views */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">{t.revenueView.monthlyViews}</span>
              <span className="font-mono text-[#F1F5F9] tabular-nums">
                {monthlyViews.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={5000}
              max={2000000}
              step={5000}
              value={monthlyViews}
              onChange={(e) => setMonthlyViews(Number(e.target.value))}
              className="w-full studio-slider"
            />
          </div>

          {/* Assumed RPM */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">{t.revenueView.assumedRpm}</span>
              <span className="font-mono text-[#E59A38] tabular-nums">
                ${rpm.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={8}
              step={0.1}
              value={rpm}
              onChange={(e) => setRpm(Number(e.target.value))}
              className="w-full studio-slider"
            />
          </div>

          {/* Average Watch Minutes */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">{t.revenueView.avgWatchMinutes}</span>
              <span className="font-mono text-[#F1F5F9] tabular-nums">
                {avgWatchMin} min
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={480}
              step={5}
              value={avgWatchMin}
              onChange={(e) => setAvgWatchMin(Number(e.target.value))}
              className="w-full studio-slider"
            />
          </div>
        </div>

        {/* Clean 3-Column Metric Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 border-t border-[#252B38]">
          <div>
            <div className="text-xs text-[#94A3B8]">
              {t.revenueView.estMonthlyRevenue}
            </div>
            <div className="text-3xl font-mono font-semibold text-[#E59A38] tabular-nums mt-1">
              {formatUsd(estMonthlyRevenue)}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#94A3B8]">
              {t.revenueView.estYearlyRevenue}
            </div>
            <div className="text-3xl font-mono font-semibold text-[#F1F5F9] tabular-nums mt-1">
              {formatUsd(estYearlyRevenue)}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#94A3B8]">
              {t.revenueView.viewsFor4000h}
            </div>
            <div className="text-3xl font-mono font-semibold text-[#F1F5F9] tabular-nums mt-1">
              {viewsFor4000Hours.toLocaleString()}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#64748B] leading-relaxed">
          {t.revenueView.disclaimer}
        </p>
      </section>

      {/* Bottom 2-Column Reference Table & Strategy */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 4,000 Watch-Hours Table */}
        <section className="xl:col-span-7 border border-[#252B38] bg-[#12151C] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#252B38]">
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              {t.revenueView.tableTitle}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              {t.revenueView.tableSubtitle}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#252B38] text-[#94A3B8] bg-[#0E1117]">
                  <th className="px-5 py-3 font-medium">
                    {t.revenueView.colAvgDuration}
                  </th>
                  <th className="px-5 py-3 font-medium text-right">
                    {t.revenueView.colRequiredViews}
                  </th>
                  <th className="px-5 py-3 font-medium text-right">
                    {t.revenueView.colWatchHoursPer1k}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38]">
                {WATCH_TIME_ROWS.map((row) => {
                  const reqViews = Math.round((4000 * 60) / row.minutes);
                  const hoursPer1k = Math.round((1000 * row.minutes) / 60);
                  const isHighlighted = avgWatchMin === row.minutes;
                  return (
                    <tr
                      key={row.minutes}
                      onClick={() => setAvgWatchMin(row.minutes)}
                      className={`cursor-pointer transition-colors ${
                        isHighlighted
                          ? "bg-[#E59A38]/10 text-[#F1F5F9]"
                          : "hover:bg-[#181C25] text-[#CBD5E1]"
                      }`}
                    >
                      <td className="px-5 py-3 font-medium">
                        {language === "tr" ? row.labelTr : row.labelEn}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#F1F5F9]">
                        {reqViews.toLocaleString()}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#94A3B8]">
                        {hoursPer1k.toLocaleString()} h
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Sub-Categories & Originality Policy */}
        <section className="xl:col-span-5 border border-[#252B38] bg-[#12151C] rounded-lg p-5 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              {t.revenueView.monetizationNoteTitle}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
              {t.revenueView.monetizationNoteBody}
            </p>
          </div>

          <div className="pt-4 border-t border-[#252B38]">
            <h3 className="text-xs font-semibold text-[#CBD5E1] mb-3">
              {t.revenueView.subCategoryTitle}
            </h3>
            <div className="divide-y divide-[#252B38]">
              {HIGH_POTENTIAL_NICHES.map((niche) => (
                <div key={niche.name} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="text-xs font-medium text-[#F1F5F9]">
                    {niche.name}
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    {language === "tr" ? niche.focusTr : niche.focusEn}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
