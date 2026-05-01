"use client";

import { useEffect, useMemo, useState } from "react";

const HOURS = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MINUTES = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, "0")
);
const PERIODS = ["AM", "PM"] as const;
const STORAGE_KEY = "parking-sessions-v1";

type Period = (typeof PERIODS)[number];
type View = "dashboard" | "entry" | "history";

type ParkingSession = {
  id: string;
  dateKey: string;
  dateLabel: string;
  inTime: string;
  outTime: string;
  durationMinutes: number;
  durationDecimal: string;
  createdAt: string;
};

function toMinutes(hour: string, minute: string, period: Period) {
  const hourNum = Number(hour) % 12;
  const normalizedHour = period === "PM" ? hourNum + 12 : hourNum;
  return normalizedHour * 60 + Number(minute);
}

function formatDurationDecimal(totalMinutes: number) {
  const decimal = totalMinutes / 60;
  return decimal.toFixed(2);
}

function formatPickerTime(hour: string, minute: string, period: Period) {
  return `${hour}:${minute} ${period}`;
}

function getCurrentPickerParts() {
  const now = new Date();
  const hours24 = now.getHours();
  const minutes = now.getMinutes();
  const period: Period = hours24 >= 12 ? "PM" : "AM";
  const hour12 = hours24 % 12 || 12;
  return {
    hour: String(hour12),
    minute: String(minutes).padStart(2, "0"),
    period,
  };
}

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateLabel(date: Date) {
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getWeekStart(input: Date) {
  const date = new Date(input);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function PickerColumn({
  value,
  options,
  onChange,
  label,
  selectClassName = "",
}: {
  value: string;
  options: readonly string[];
  onChange: (next: string) => void;
  label: string;
  selectClassName?: string;
}) {
  return (
    <div className="relative flex w-full items-center justify-center">
      <label className="sr-only">{label}</label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-12 w-full appearance-none rounded-full border border-transparent bg-transparent px-2 text-center text-4xl font-semibold tracking-wide text-slate-800 outline-none transition focus:border-[#e7b3df] ${selectClassName}`}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function TimeCard({
  title,
  hour,
  minute,
  period,
  onHourChange,
  onMinuteChange,
  onPeriodChange,
}: {
  title: string;
  hour: string;
  minute: string;
  period: Period;
  onHourChange: (next: string) => void;
  onMinuteChange: (next: string) => void;
  onPeriodChange: (next: Period) => void;
}) {
  return (
    <section>
      <h2 className="mb-2 text-[1.9rem] font-semibold text-slate-800">{title}</h2>
      <div className="rounded-[22px] border border-slate-300 bg-[#f2f3f5] p-3 shadow-[0_2px_8px_rgba(15,23,42,0.08)]">
        <div className="overflow-hidden rounded-[18px] border border-slate-300 bg-[#f2f3f5] p-2.5">
          <div className="relative rounded-full border border-[#ecb7e4] bg-[#f3edf3] px-2 py-2">
            <div className="grid grid-cols-[1fr_auto_1fr_1.2fr] items-center justify-items-center gap-1">
              <PickerColumn
                value={hour}
                options={HOURS}
                onChange={onHourChange}
                label={`${title} hour`}
                selectClassName="text-4xl"
              />
              <span className="text-4xl font-semibold leading-none text-slate-800">
                :
              </span>
              <PickerColumn
                value={minute}
                options={MINUTES}
                onChange={onMinuteChange}
                label={`${title} minute`}
                selectClassName="text-4xl"
              />
              <PickerColumn
                value={period}
                options={PERIODS}
                onChange={(next) => onPeriodChange(next as Period)}
                label={`${title} period`}
                selectClassName="min-w-[88px] text-3xl font-bold tracking-normal"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function DashboardIcon({ active = false }: { active?: boolean }) {
  const color = active ? "#EF69C8" : "#9BA5AF";
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="6" height="6" rx="1.4" stroke={color} strokeWidth="1.8" />
      <rect x="14" y="4" width="6" height="6" rx="1.4" stroke={color} strokeWidth="1.8" />
      <rect x="4" y="14" width="6" height="6" rx="1.4" stroke={color} strokeWidth="1.8" />
      <rect x="14" y="14" width="6" height="6" rx="1.4" stroke={color} strokeWidth="1.8" />
    </svg>
  );
}

function EntryIcon({ active = false }: { active?: boolean }) {
  const color = active ? "#EF69C8" : "#9BA5AF";
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth="1.8" />
      <path d="M12 8.5V15.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8.5 12H15.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function HistoryIcon({ active = false }: { active?: boolean }) {
  const color = active ? "#EF69C8" : "#9BA5AF";
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M5.5 11a6.5 6.5 0 1 1 2 4.7"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M5.5 6.5V11h4.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 9v3.2l2.5 1.4" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function Home() {
  const defaultOutTime = getCurrentPickerParts();
  const [activeView, setActiveView] = useState<View>("entry");
  const [inHour, setInHour] = useState("9");
  const [inMinute, setInMinute] = useState("00");
  const [inPeriod, setInPeriod] = useState<Period>("AM");
  const [outHour, setOutHour] = useState(defaultOutTime.hour);
  const [outMinute, setOutMinute] = useState(defaultOutTime.minute);
  const [outPeriod, setOutPeriod] = useState<Period>(defaultOutTime.period);
  const [hasCalculated, setHasCalculated] = useState(false);
  const [sessions, setSessions] = useState<ParkingSession[]>(() => {
    if (typeof window === "undefined") {
      return [];
    }
    const savedSessions = window.localStorage.getItem(STORAGE_KEY);
    if (!savedSessions) {
      return [];
    }
    try {
      const parsed = JSON.parse(savedSessions) as ParkingSession[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const computedMinutes = useMemo(() => {
    const start = toMinutes(inHour, inMinute, inPeriod);
    const end = toMinutes(outHour, outMinute, outPeriod);
    return end >= start ? end - start : end + 24 * 60 - start;
  }, [inHour, inMinute, inPeriod, outHour, outMinute, outPeriod]);
  const result = hasCalculated ? formatDurationDecimal(computedMinutes) : "0.00";

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }, [sessions]);

  const groupedHistory = useMemo(() => {
    const grouped = sessions.reduce<Record<string, ParkingSession[]>>((acc, session) => {
      if (!acc[session.dateKey]) {
        acc[session.dateKey] = [];
      }
      acc[session.dateKey].push(session);
      return acc;
    }, {});

    return Object.entries(grouped)
      .sort(([a], [b]) => (a > b ? -1 : 1))
      .map(([dateKey, entries]) => ({
        dateKey,
        dateLabel: entries[0]?.dateLabel ?? dateKey,
        entries: entries.sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1)),
      }));
  }, [sessions]);

  const dashboardStats = useMemo(() => {
    const now = new Date();
    const todayKey = formatDateKey(now);
    const month = now.getMonth();
    const year = now.getFullYear();
    const weekStart = getWeekStart(now);

    let todayMinutes = 0;
    let monthlyMinutes = 0;
    let weekMinutes = 0;
    let todayCount = 0;
    let weekCount = 0;

    sessions.forEach((session) => {
      const createdDate = new Date(session.createdAt);
      if (session.dateKey === todayKey) {
        todayMinutes += session.durationMinutes;
        todayCount += 1;
      }
      if (createdDate.getMonth() === month && createdDate.getFullYear() === year) {
        monthlyMinutes += session.durationMinutes;
      }
      if (createdDate >= weekStart) {
        weekMinutes += session.durationMinutes;
        weekCount += 1;
      }
    });

    return {
      todayMinutes,
      monthlyMinutes,
      weekMinutes,
      todayCount,
      weekCount,
    };
  }, [sessions]);

  const handleCalculate = () => {
    const formattedDuration = formatDurationDecimal(computedMinutes);
    setHasCalculated(true);

    const now = new Date();
    const newSession: ParkingSession = {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 9)}`,
      dateKey: formatDateKey(now),
      dateLabel: formatDateLabel(now),
      inTime: formatPickerTime(inHour, inMinute, inPeriod),
      outTime: formatPickerTime(outHour, outMinute, outPeriod),
      durationMinutes: computedMinutes,
      durationDecimal: formattedDuration,
      createdAt: now.toISOString(),
    };

    setSessions((previous) => [newSession, ...previous]);
  };

  const renderEntryView = () => {
    return (
      <div className="rounded-[28px] border border-[#E5E7EB] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.08)]">
        <TimeCard
          title="In Time"
          hour={inHour}
          minute={inMinute}
          period={inPeriod}
          onHourChange={setInHour}
          onMinuteChange={setInMinute}
          onPeriodChange={setInPeriod}
        />

        <div className="my-5 h-px bg-slate-300" />

        <TimeCard
          title="Out Time"
          hour={outHour}
          minute={outMinute}
          period={outPeriod}
          onHourChange={setOutHour}
          onMinuteChange={setOutMinute}
          onPeriodChange={setOutPeriod}
        />

        <button
          type="button"
          onClick={handleCalculate}
          className="mt-6 w-full rounded-3xl bg-[#d36ec9] py-4 text-center text-2xl font-bold tracking-wide text-white shadow-[0_8px_14px_rgba(211,110,201,0.35)] transition hover:bg-[#c95cbe] active:translate-y-px"
        >
          CALCULATE TOTAL
        </button>

        <div className="mt-4 text-center">
          <p className="text-6xl font-extrabold leading-none tracking-tight text-slate-900">
            {result}
          </p>
          <p className="mt-2 text-base font-semibold tracking-wide text-slate-500">
            Total Hours
          </p>
        </div>
      </div>
    );
  };

  const renderDashboardView = () => {
    const todayDuration = dashboardStats.todayMinutes
      ? formatDurationDecimal(dashboardStats.todayMinutes)
      : "8.50";
    const monthlyDuration = formatDurationDecimal(dashboardStats.monthlyMinutes);
    const monthlyTarget = 200;
    const monthlyProgress = Math.min(
      (Number(monthlyDuration) / monthlyTarget) * 100,
      100
    );
    const weekDuration = dashboardStats.weekMinutes
      ? formatDurationDecimal(dashboardStats.weekMinutes)
      : "32.5";
    const avgPerDay = dashboardStats.weekMinutes
      ? (dashboardStats.weekMinutes / 60 / 5).toFixed(1)
      : "6.5";

    return (
      <div className="space-y-4">
        <div className="rounded-[22px] border border-[#E5E7EB] bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.08)]">
          <div className="mb-7 flex items-center gap-3">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9.4" stroke="#1C2B33" strokeWidth="2" />
              <path d="M12 7.5V12l3 1.8" stroke="#1C2B33" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <h2 className="text-[2rem] font-bold text-slate-800">Today&apos;s Status</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-[2rem] font-medium text-slate-500">Status</p>
              <span className="rounded-full bg-[#F8D8F4] px-4 py-1 text-xl font-semibold text-[#D966C8]">
                Active
              </span>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-[2rem] font-medium text-slate-500">Duration</p>
              <p className="text-[2.05rem] font-bold text-slate-900">{todayDuration} hrs</p>
            </div>
          </div>
        </div>

        <div className="rounded-[22px] bg-[#10242C] p-6 shadow-[0_8px_16px_rgba(16,36,44,0.25)]">
          <h3 className="text-[2rem] font-bold text-white">Monthly Summary</h3>
          <p className="mt-5 text-xl font-medium text-slate-300">Total Hours</p>
          <div className="mt-1 flex items-end gap-2">
            <p className="text-7xl font-extrabold leading-none text-white">{monthlyDuration}</p>
            <span className="pb-2 text-4xl font-semibold text-slate-300">hrs</span>
          </div>
          <div className="mt-5 h-4 w-full rounded-full bg-[#56707D]">
            <div
              className="h-4 rounded-full bg-[#D966C8]"
              style={{ width: `${Math.max(monthlyProgress, 4)}%` }}
            />
          </div>
          <p className="mt-3 text-xl font-medium text-slate-300">Target: 200 hours/month</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.06)]">
            <p className="text-xl font-medium text-slate-500">This Week</p>
            <p className="mt-3 text-6xl font-extrabold leading-none text-slate-900">
              {weekDuration}
            </p>
            <p className="mt-1 text-3xl font-medium text-slate-500">hours</p>
          </div>

          <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.06)]">
            <p className="text-xl font-medium text-slate-500">Avg/Day</p>
            <p className="mt-3 text-6xl font-extrabold leading-none text-slate-900">
              {avgPerDay}
            </p>
            <p className="mt-1 text-3xl font-medium text-slate-500">hours</p>
          </div>
        </div>
      </div>
    );
  };

  const renderHistoryView = () => {
    if (groupedHistory.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <p className="text-lg font-semibold text-slate-600">No sessions yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Calculate a parking duration in Entry to create history.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {groupedHistory.map((group) => (
          <section
            key={group.dateKey}
            className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,0.06)]"
          >
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
              {group.dateLabel}
            </h3>
            <div className="space-y-2.5">
              {group.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 bg-[#F8F9FA] px-3 py-2.5"
                >
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-700">
                    <span>{entry.inTime}</span>
                    <span className="text-slate-400">to</span>
                    <span>{entry.outTime}</span>
                  </div>
                  <p className="mt-1 text-right text-xl font-extrabold text-slate-900">
                    {entry.durationDecimal} h
                  </p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-[#F8F9FA]">
        <main className="flex-1 px-7 pb-4 pt-6">
          <header className="mb-6 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c873de] to-[#db66c4] text-2xl shadow-[0_6px_14px_rgba(208,103,201,0.35)]">
              <span aria-hidden="true">🗓️</span>
            </div>
            <div>
              <h1 className="text-[2.1rem] font-bold leading-tight text-slate-900">
                Token Master
              </h1>
              <p className="text-base font-medium text-slate-500">
                {activeView === "dashboard"
                  ? "Overview"
                  : activeView === "history"
                    ? "Session History"
                    : "Parking Duration Tracker"}
              </p>
            </div>
          </header>

          {activeView === "entry" && renderEntryView()}
          {activeView === "dashboard" && renderDashboardView()}
          {activeView === "history" && renderHistoryView()}
        </main>

        <nav className="grid grid-cols-3 items-center gap-2 bg-[#022332] px-6 py-3.5 text-center text-sm font-semibold">
          <button
            className={`flex flex-col items-center gap-1 ${activeView === "dashboard" ? "text-[#ef69c8]" : "text-slate-400"}`}
            type="button"
            onClick={() => setActiveView("dashboard")}
          >
            <DashboardIcon active={activeView === "dashboard"} />
            <span>Dashboard</span>
          </button>
          <button
            className={`flex flex-col items-center gap-1 ${activeView === "entry" ? "text-[#ef69c8]" : "text-slate-400"}`}
            type="button"
            onClick={() => setActiveView("entry")}
          >
            <EntryIcon active={activeView === "entry"} />
            <span>Entry</span>
          </button>
          <button
            className={`flex flex-col items-center gap-1 ${activeView === "history" ? "text-[#ef69c8]" : "text-slate-400"}`}
            type="button"
            onClick={() => setActiveView("history")}
          >
            <HistoryIcon active={activeView === "history"} />
            <span>History</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
