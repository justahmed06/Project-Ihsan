import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { addDays, format } from "date-fns";
import type { ParaStatus } from "@/design-system/tokens";

export interface Feedback {
  tajwid: string;
  fluency: string;
  mutashabihat: string;
}
export interface ParaRecord {
  status: ParaStatus;
  lastHeard: string | null;
  feedback: Feedback;
  focus: string;
}
export interface Assignment {
  para: number;
  portion: string;
  sessionId: string | null;
  note: string;
  assignedAt: string;
}
export interface Student {
  id: string;
  name: string;
  initials: string;
  city: string;
  since: string;
  focusTag: FocusTag;
  paras: Record<number, ParaRecord>;
  assignment: Assignment | null;
}
export interface Session {
  id: string;
  studentId: string;
  date: string;
  time: string;
  portion: string;
  mode: "Video call" | "In person";
}
export interface RoadmapItem {
  id: string;
  week: 0 | 1;
  day: string;
  para: number;
  portion: string;
  prepared: boolean;
}
export interface Reflection {
  id: string;
  text: string;
  createdAt: string;
}
export const FOCUS_TAGS = ["Mutashabihat", "Fluency", "Tajwid", "Ramadan preparation"] as const;
export type FocusTag = (typeof FOCUS_TAGS)[number];

interface IhsanState {
  students: Student[];
  sessions: Session[];
  roadmap: RoadmapItem[];
  reflections: Reflection[];
  ramadanStart: string;
}

const KEY = "ihsan-demo-state-v1";
export const HAFIZ_ID = "bilal";
export const QARI_NAME = "Qari Usman Tariq";

const code: Record<string, ParaStatus> = { S: "strong", R: "revise", W: "weak", U: "unassessed" };
const notes: Record<ParaStatus, Feedback & { focus: string }> = {
  strong: {
    tajwid: "Madd lengths were even and unhurried throughout.",
    fluency: "Flowed without pause; transitions between ruku were calm.",
    mutashabihat: "No confusion between similar passages this time.",
    focus: "Keep in the weekly cycle — one quiet reading is enough.",
  },
  revise: {
    tajwid: "Watch the ghunnah on noon mushaddad — it shortened when you sped up.",
    fluency: "Two hesitations near the middle of the Para; both self-corrected.",
    mutashabihat: "Take note of the parallel endings — mark them in your mushaf.",
    focus: "Read the second half twice before our next sitting.",
  },
  weak: {
    tajwid: "Qalqalah was soft in places; let it settle before moving on.",
    fluency: "Several pauses to search for the opening of ayat. Very natural after a long gap.",
    mutashabihat: "Similar phrasing with a neighbouring Para caused a crossover twice.",
    focus: "Small daily portions — one page at a time, heard aloud.",
  },
  unassessed: { tajwid: "", fluency: "", mutashabihat: "", focus: "" },
};

function makeParas(pattern: string, seed: number): Record<number, ParaRecord> {
  const p = pattern.padEnd(30, "U");
  const out: Record<number, ParaRecord> = {};
  for (let i = 1; i <= 30; i++) {
    const status = code[p[i - 1]] ?? "unassessed";
    const n = notes[status];
    out[i] = {
      status,
      lastHeard: status === "unassessed" ? null : format(addDays(new Date(), -((i * 7 + seed * 3) % 58) - 2), "yyyy-MM-dd"),
      feedback: { tajwid: n.tajwid, fluency: n.fluency, mutashabihat: n.mutashabihat },
      focus: n.focus,
    };
  }
  return out;
}

const day = (n: number) => format(addDays(new Date(), n), "yyyy-MM-dd");

function seed(): IhsanState {
  const students: Student[] = [
    { id: "bilal", name: "Bilal Ahmad", initials: "BA", city: "Leicester", since: "2021", focusTag: "Ramadan preparation", paras: makeParas("SSSRSSRWSRRSSWRSSRRWUUSSRSSSSS", 1), assignment: null },
    { id: "yusuf", name: "Yusuf Rahman", initials: "YR", city: "Bradford", since: "2022", focusTag: "Mutashabihat", paras: makeParas("SRRSWRRSSRWWSRRSSSRSSRUUUSSSSS", 2), assignment: null },
    { id: "hamza", name: "Hamza Siddiqui", initials: "HS", city: "Birmingham", since: "2019", focusTag: "Fluency", paras: makeParas("SSSSSSSRSSSSRSSSSSRSSSSRSSSSSS", 3), assignment: null },
    { id: "ibrahim", name: "Ibrahim Qureshi", initials: "IQ", city: "Glasgow", since: "2024", focusTag: "Tajwid", paras: makeParas("SRWWRUUUUUUUUUUUUUUUUUUUUURSSS", 4), assignment: null },
    { id: "zayd", name: "Zayd Malik", initials: "ZM", city: "East London", since: "2023", focusTag: "Mutashabihat", paras: makeParas("RRSWWRSRRWSSRRWWRSSRRSRSWRRSSS", 5), assignment: null },
    { id: "idris", name: "Idris Chaudhry", initials: "IC", city: "Luton", since: "2020", focusTag: "Ramadan preparation", paras: makeParas("SSRSSSRSSRSSSRWSSRSSSSRSUUSSSS", 6), assignment: null },
  ];
  students[0].assignment = {
    para: 8,
    portion: "Para 8 — Al-A'raf 1–58, two readings aloud",
    sessionId: "s1",
    note: "Go gently with the opening of Al-A'raf. We will sit with it together on Thursday.",
    assignedAt: day(-2),
  };
  return {
    students,
    sessions: [
      { id: "s1", studentId: "bilal", date: day(2), time: "After Fajr · 6:15", portion: "Para 8 · Al-A'raf 1–58", mode: "Video call" },
      { id: "s2", studentId: "yusuf", date: day(1), time: "After Isha · 20:45", portion: "Para 11 · Mutashabihat in Yunus", mode: "Video call" },
      { id: "s3", studentId: "zayd", date: day(3), time: "After Asr · 16:30", portion: "Para 4 · Al-Imran 93–200", mode: "In person" },
      { id: "s4", studentId: "hamza", date: day(4), time: "After Maghrib · 18:40", portion: "Para 19 · full listening", mode: "In person" },
      { id: "s5", studentId: "ibrahim", date: day(5), time: "After Fajr · 6:30", portion: "Para 3 · Ayat al-Kursi to end", mode: "Video call" },
      { id: "s6", studentId: "bilal", date: day(9), time: "After Fajr · 6:15", portion: "Para 14 · An-Nahl", mode: "Video call" },
      { id: "s7", studentId: "idris", date: day(6), time: "After Isha · 21:00", portion: "Para 15 · Al-Kahf", mode: "Video call" },
    ],
    roadmap: [
      { id: "r1", week: 0, day: "Saturday", para: 7, portion: "Al-An'am 1–45", prepared: true },
      { id: "r2", week: 0, day: "Sunday", para: 7, portion: "Al-An'am 46–110", prepared: true },
      { id: "r3", week: 0, day: "Monday", para: 8, portion: "Al-A'raf 1–31", prepared: false },
      { id: "r4", week: 0, day: "Tuesday", para: 8, portion: "Al-A'raf 32–58", prepared: false },
      { id: "r5", week: 0, day: "Wednesday", para: 20, portion: "An-Naml 56 – Al-Qasas 28 (gentle reading)", prepared: false },
      { id: "r6", week: 1, day: "Saturday", para: 14, portion: "Al-Hijr complete", prepared: false },
      { id: "r7", week: 1, day: "Sunday", para: 14, portion: "An-Nahl 1–64", prepared: false },
      { id: "r8", week: 1, day: "Tuesday", para: 14, portion: "An-Nahl 65–128", prepared: false },
      { id: "r9", week: 1, day: "Thursday", para: 21, portion: "Listen-through before review", prepared: false },
    ],
    reflections: [
      { id: "f1", text: "The opening of Al-A'raf still feels unfamiliar after the long break. I read it after Fajr and it settled a little.", createdAt: day(-3) },
    ],
    ramadanStart: day(68),
  };
}

function load(): IhsanState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as IhsanState;
  } catch {
    /* ignore */
  }
  return seed();
}

interface Ctx extends IhsanState {
  updatePara: (studentId: string, para: number, rec: ParaRecord) => void;
  assign: (studentId: string, a: Assignment) => void;
  togglePrepared: (id: string) => void;
  addReflection: (text: string) => void;
  deleteReflection: (id: string) => void;
  reset: () => void;
}

const IhsanContext = createContext<Ctx | null>(null);

export function IhsanProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<IhsanState>(load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const updatePara = useCallback((studentId: string, para: number, rec: ParaRecord) => {
    setState((s) => ({
      ...s,
      students: s.students.map((st) => (st.id === studentId ? { ...st, paras: { ...st.paras, [para]: rec } } : st)),
    }));
  }, []);
  const assign = useCallback((studentId: string, a: Assignment) => {
    setState((s) => ({ ...s, students: s.students.map((st) => (st.id === studentId ? { ...st, assignment: a } : st)) }));
  }, []);
  const togglePrepared = useCallback((id: string) => {
    setState((s) => ({ ...s, roadmap: s.roadmap.map((r) => (r.id === id ? { ...r, prepared: !r.prepared } : r)) }));
  }, []);
  const addReflection = useCallback((text: string) => {
    setState((s) => ({
      ...s,
      reflections: [{ id: `f${Date.now()}`, text, createdAt: format(new Date(), "yyyy-MM-dd") }, ...s.reflections],
    }));
  }, []);
  const deleteReflection = useCallback((id: string) => {
    setState((s) => ({ ...s, reflections: s.reflections.filter((r) => r.id !== id) }));
  }, []);
  const reset = useCallback(() => setState(seed()), []);

  const value = useMemo(
    () => ({ ...state, updatePara, assign, togglePrepared, addReflection, deleteReflection, reset }),
    [state, updatePara, assign, togglePrepared, addReflection, deleteReflection, reset],
  );
  return <IhsanContext.Provider value={value}>{children}</IhsanContext.Provider>;
}

export function useIhsan() {
  const ctx = useContext(IhsanContext);
  if (!ctx) throw new Error("useIhsan must be used within IhsanProvider");
  return ctx;
}

export const statusesOf = (st: Student) => Array.from({ length: 30 }, (_, i) => st.paras[i + 1].status);
