import React from 'react';
import { Activity, BarChart3, Clock, HeartPulse, Info, Moon, Sparkles } from 'lucide-react';
import { DailyBiometricRecord, SleepDebtPlan } from '../types/health';
import { formatMinutesToHm } from '../utils/biometricsEngine';
import { PageShell } from '../components/PageShell';

interface SleepPageProps {
  today: DailyBiometricRecord | null;
  records: DailyBiometricRecord[];
  sleepPlan: SleepDebtPlan;
  onBack: () => void;
  onOpenDocs: () => void;
  onOpenSettings: () => void;
  onOpenVitalsLog: () => void;
}

function formatClock(iso: string | null): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export const SleepPage: React.FC<SleepPageProps> = ({
  today,
  records,
  sleepPlan,
  onBack,
  onOpenDocs,
  onOpenSettings,
  onOpenVitalsLog,
}) => {
  const sleep = today?.sleep ?? null;
  const totalInBed = sleep ? Math.max(1, sleep.timeInBedMin) : 1;
  const totalSleep = sleep ? Math.max(1, sleep.totalSleepMin) : 1;

  const deepPct = sleep ? Math.round((sleep.stages.deepMin / totalSleep) * 100) : 0;
  const remPct = sleep ? Math.round((sleep.stages.remMin / totalSleep) * 100) : 0;
  const lightPct = sleep ? Math.round((sleep.stages.lightMin / totalSleep) * 100) : 0;
  const awakePct = sleep ? Math.round((sleep.stages.awakeMin / totalInBed) * 100) : 0;
  const restorativeMin = sleep ? sleep.stages.deepMin + sleep.stages.remMin : 0;
  const restorativePct = sleep ? Math.round((restorativeMin / totalSleep) * 100) : 0;

  // Overnight HR stats from hourlySeries (00:00–06:00)
  const nightHrVals = (today?.hourlySeries ?? [])
    .filter((p) => p.hour >= 0 && p.hour <= 6 && p.hrBpm > 0)
    .map((p) => p.hrBpm);
  const lowestNightHr = nightHrVals.length > 0 ? Math.min(...nightHrVals) : today?.restingHrBpm ?? null;
  const avgNightHr =
    nightHrVals.length > 0
      ? Math.round(nightHrVals.reduce((a, b) => a + b, 0) / nightHrVals.length)
      : today?.restingHrBpm ?? null;

  // Last 7 days sleep history
  const last7 = records.slice(-7);
  const needHours = sleepPlan.personalBaselineNeedMin / 60;
  const maxChartHours = Math.max(
    10,
    needHours + 1,
    ...last7.map((r) => (r.sleep ? r.sleep.totalSleepMin / 60 : 0))
  );

  return (
    <PageShell
      title="Sleep & Regularity"
      subtitle="Personal Need & 7-Day Rhythm"
      onBack={onBack}
      onOpenDocs={onOpenDocs}
    >
      {/* Hero Sleep Performance & Regularity */}
      <section className="aether-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-300">
              Last Night Duration
            </p>
            <p className="tabular-mono mt-1 text-4xl font-bold text-white">
              {sleep ? formatMinutesToHm(sleep.totalSleepMin) : '--'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {sleep ? `${sleep.efficiencyPct}% sleep efficiency` : 'No sleep session synced yet'}
            </p>
          </div>
          <div className="shrink-0 rounded-2xl border border-indigo-400/25 bg-indigo-500/10 px-3.5 py-2.5 text-right">
            <p className="text-[10px] uppercase text-indigo-200">7d Regularity</p>
            <p className="tabular-mono mt-0.5 text-xl font-bold text-white">
              {sleepPlan.regularityScorePct !== null ? `${sleepPlan.regularityScorePct}%` : '--'}
            </p>
            <p className="text-[10px] text-indigo-300">{sleepPlan.regularityLabel}</p>
          </div>
        </div>

        {/* Sleep Window & Continuity Mini-Grid */}
        {sleep && (
          <div className="grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3.5 text-center">
            <div className="rounded-2xl border border-white/[0.05] bg-[#080B10] p-2.5">
              <p className="text-[10px] uppercase text-slate-400">Window</p>
              <p className="tabular-mono mt-1 text-xs font-bold text-white">
                {formatClock(sleep.bedtimeIso)}–{formatClock(sleep.wakeTimeIso)}
              </p>
              <p className="text-[10px] text-slate-500">Bed → Wake</p>
            </div>
            <div className="rounded-2xl border border-white/[0.05] bg-[#080B10] p-2.5">
              <p className="text-[10px] uppercase text-slate-400">Time in Bed</p>
              <p className="tabular-mono mt-1 text-xs font-bold text-white">
                {formatMinutesToHm(sleep.timeInBedMin)}
              </p>
              <p className="text-[10px] text-emerald-300">{sleep.efficiencyPct}% eff.</p>
            </div>
            <div className="rounded-2xl border border-white/[0.05] bg-[#080B10] p-2.5">
              <p className="text-[10px] uppercase text-slate-400">Restorative</p>
              <p className="tabular-mono mt-1 text-xs font-bold text-indigo-300">
                {formatMinutesToHm(restorativeMin)}
              </p>
              <p className="text-[10px] text-slate-400">{restorativePct}% (35–45%)</p>
            </div>
          </div>
        )}

        {!sleep && (
          <button
            type="button"
            onClick={onOpenVitalsLog}
            className="w-full rounded-xl border border-white/15 bg-white/[0.05] py-2.5 text-xs font-semibold text-white"
          >
            Log Last Night’s Sleep Manually
          </button>
        )}
      </section>

      {/* Adaptive Personal Sleep Need & Capped Bedtime Planner */}
      <section className="aether-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-400" />
            <h2 className="text-sm font-semibold text-white">Smart Bedtime Planner</h2>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-xs font-medium text-indigo-300 hover:text-indigo-200"
          >
            Edit Target
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-indigo-400/30 bg-indigo-500/15 p-3">
            <p className="text-[10px] text-indigo-200">Tonight Bed</p>
            <p className="tabular-mono mt-1 text-lg font-bold text-white">{sleepPlan.recommendedBedtime}</p>
            <p className="tabular-mono text-[10px] text-indigo-300">Wake {sleepPlan.targetWakeTime}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-[#080B10] p-3">
            <p className="text-[10px] text-slate-400">Personal Need</p>
            <p className="tabular-mono mt-1 text-base font-bold text-white">
              {formatMinutesToHm(sleepPlan.personalBaselineNeedMin)}
            </p>
            <p className="text-[10px] text-emerald-300">
              {sleepPlan.isAutoCalibratedNeed ? 'Auto-calibrated' : 'Custom set'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-[#080B10] p-3">
            <p className="text-[10px] text-slate-400">7d Deficit</p>
            <p className="tabular-mono mt-1 text-base font-bold text-white">
              {sleepPlan.hasSleepData ? formatMinutesToHm(sleepPlan.rolling7dDebtMin) : '--'}
            </p>
            <p className="text-[10px] text-slate-500">+{sleepPlan.todayStrainAdjustmentMin}m strain</p>
          </div>
        </div>

        {sleepPlan.bedtimeShiftCappedNote && (
          <div className="flex items-start gap-2 rounded-xl border border-indigo-400/20 bg-indigo-500/[0.08] px-3 py-2 text-xs text-indigo-200">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-300" />
            <span>{sleepPlan.bedtimeShiftCappedNote}</span>
          </div>
        )}
      </section>

      {/* Detailed Nightly Sleep Stages with Percentages & Target Bands */}
      <section className="aether-card rounded-3xl p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Moon className="h-4 w-4 text-indigo-400" />
            <h2 className="text-sm font-semibold text-white">Sleep Stage Architecture</h2>
          </div>
          {sleep && (
            <span className="tabular-mono rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-200">
              Deep+REM {restorativePct}%
            </span>
          )}
        </div>

        {sleep ? (
          <>
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div style={{ width: `${(sleep.stages.deepMin / totalInBed) * 100}%` }} className="bg-indigo-400" />
              <div style={{ width: `${(sleep.stages.remMin / totalInBed) * 100}%` }} className="bg-cyan-400" />
              <div style={{ width: `${(sleep.stages.lightMin / totalInBed) * 100}%` }} className="bg-slate-500" />
              <div style={{ width: `${(sleep.stages.awakeMin / totalInBed) * 100}%` }} className="bg-amber-400" />
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {[
                { label: 'Deep Sleep', min: sleep.stages.deepMin, pct: deepPct, target: 'Typical 15–25%', dot: 'bg-indigo-400', bar: 'bg-indigo-400' },
                { label: 'REM Sleep', min: sleep.stages.remMin, pct: remPct, target: 'Typical 20–25%', dot: 'bg-cyan-400', bar: 'bg-cyan-400' },
                { label: 'Light Sleep', min: sleep.stages.lightMin, pct: lightPct, target: 'Typical 45–55%', dot: 'bg-slate-400', bar: 'bg-slate-400' },
                { label: 'Awake in Bed', min: sleep.stages.awakeMin, pct: awakePct, target: 'Typical < 5%', dot: 'bg-amber-400', bar: 'bg-amber-400' },
              ].map((st) => (
                <div
                  key={st.label}
                  className="rounded-2xl border border-white/[0.06] bg-[#080B10] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-300">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`} />
                      <span className="truncate text-[11px] font-medium">{st.label}</span>
                    </span>
                    <span className="tabular-mono shrink-0 text-[10px] font-semibold text-slate-400">{st.pct}%</span>
                  </div>
                  <p className="tabular-mono text-base font-bold text-white">{formatMinutesToHm(st.min)}</p>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${Math.min(100, st.pct)}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-500">{st.target}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/12 py-5 text-center text-xs text-slate-400">
            Wear your watch overnight and sync Health Connect to view sleep stages.
          </p>
        )}

        <div className="flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] leading-relaxed text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Optical wrist sensors are strong at total sleep hours (~85–90%) but only ~65% accurate on Deep vs REM. AETHER caps stage weighting at 15% so staging noise won’t distort your Recovery.
          </span>
        </div>
      </section>

      {/* Overnight Cardiovascular & Oxygen Recovery */}
      <section className="aether-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <HeartPulse className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-white">Overnight Physiology</h2>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-white/[0.06] bg-[#080B10] p-3">
            <p className="text-[10px] uppercase text-slate-400">Lowest HR</p>
            <p className="tabular-mono mt-1 text-base font-bold text-emerald-400">
              {lowestNightHr !== null ? `${lowestNightHr}` : '--'}
            </p>
            <p className="text-[10px] text-slate-500">bpm nadir</p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-[#080B10] p-3">
            <p className="text-[10px] uppercase text-slate-400">Avg Sleep HR</p>
            <p className="tabular-mono mt-1 text-base font-bold text-white">
              {avgNightHr !== null ? `${avgNightHr}` : '--'}
            </p>
            <p className="text-[10px] text-slate-500">bpm avg</p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-[#080B10] p-3">
            <p className="text-[10px] uppercase text-slate-400">
              {today?.overnightHrvMs ? 'Night HRV' : 'Blood SpO2'}
            </p>
            <p className="tabular-mono mt-1 text-base font-bold text-cyan-300">
              {today?.overnightHrvMs
                ? `${today.overnightHrvMs} ms`
                : today?.spo2Pct
                  ? `${today.spo2Pct}%`
                  : '--'}
            </p>
            <p className="text-[10px] text-slate-500">
              {today?.overnightHrvMs ? 'RMSSD' : 'overnight'}
            </p>
          </div>
        </div>
      </section>

      {/* 7-Day Sleep Duration vs Personal Need */}
      {last7.length > 0 && (
        <section className="aether-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-400" />
              <h2 className="text-sm font-semibold text-white">7-Day Sleep vs. Personal Need</h2>
            </div>
            <span className="tabular-mono text-[10px] text-indigo-300">
              Need {needHours.toFixed(1)}h
            </span>
          </div>

          <div className="relative pt-3">
            {/* Target Need Dashed Line */}
            <div
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-emerald-400/45"
              style={{ bottom: `${28 + (needHours / maxChartHours) * 96}px` }}
            />
            <div className="flex h-32 items-end justify-between gap-2">
              {last7.map((rec) => {
                const hrs = rec.sleep ? rec.sleep.totalSleepMin / 60 : 0;
                const barH = hrs > 0 ? Math.max(8, Math.round((hrs / maxChartHours) * 96)) : 4;
                const met = hrs >= needHours;
                const dayLbl = new Date(`${rec.date}T12:00:00`).toLocaleDateString([], { weekday: 'short' }).slice(0, 2);
                return (
                  <div key={rec.date} className="flex flex-1 flex-col items-center justify-end">
                    <span className="tabular-mono mb-1 text-[9.5px] text-slate-400">
                      {hrs > 0 ? `${hrs.toFixed(1)}` : '--'}
                    </span>
                    <div
                      className={`w-full max-w-[28px] rounded-t-lg transition-all duration-500 ${
                        hrs === 0
                          ? 'bg-white/[0.06]'
                          : met
                            ? 'bg-indigo-400'
                            : 'bg-amber-400/80'
                      }`}
                      style={{ height: `${barH}px` }}
                    />
                    <span className="mt-1.5 text-[10px] text-slate-400">{dayLbl}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3 w-3 text-emerald-400" />
              Green line = {formatMinutesToHm(sleepPlan.personalBaselineNeedMin)} target
            </span>
            <span>Indigo = Met · Amber = Short</span>
          </div>
        </section>
      )}
    </PageShell>
  );
};
