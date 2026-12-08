import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { PARAS } from "@/data/paras";
import { ihsanApi } from "@/lib/api";
import { STATUS_ORDER, statusMeta, type ParaStatus } from "@/design-system/tokens";
import { SectionHeader } from "@/design-system/SectionHeader";
import { ParaTile } from "@/design-system/ParaTile";
import { RetentionStrip } from "@/design-system/RetentionStrip";
import { StatusGlyph } from "@/design-system/StatusBadge";
import { EmptyState } from "@/design-system/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function LiveAssessPage() {
  const [, params] = useRoute("/app/assess/:studentId");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ["qari-students"],
    queryFn: ihsanApi.listQariStudents,
  });

  const students = data?.students ?? [];
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedPara, setSelectedPara] = useState<number>(1);

  const [status, setStatus] = useState<ParaStatus>("strong");
  const [tajwidNote, setTajwidNote] = useState("");
  const [fluencyNote, setFluencyNote] = useState("");
  const [mutashabihatNote, setMutashabihatNote] = useState("");
  const [revisionFocus, setRevisionFocus] = useState("");

  const [assignPortion, setAssignPortion] = useState("");
  const [assignNote, setAssignNote] = useState("");

  const activeStudent =
    students.find((s) => s.id === (selectedStudentId || params?.studentId)) ?? students[0] ?? null;

  useEffect(() => {
    if (!activeStudent) return;
    const rec = activeStudent.paras[selectedPara];
    setStatus(rec?.status ?? "unassessed");
    setTajwidNote(rec?.feedback.tajwid ?? "");
    setFluencyNote(rec?.feedback.fluency ?? "");
    setMutashabihatNote(rec?.feedback.mutashabihat ?? "");
    setRevisionFocus(rec?.focus ?? "");
  }, [activeStudent?.id, selectedPara]);

  const assessMutation = useMutation({
    mutationFn: () =>
      ihsanApi.assessPara(activeStudent!.id, selectedPara, {
        status,
        tajwidNote,
        fluencyNote,
        mutashabihatNote,
        revisionFocus,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["qari-students"] });
      toast({
        title: `Para ${selectedPara} saved for ${activeStudent!.displayName}`,
        description: `Classified ${statusMeta[status].label} · shared privately.`,
      });
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Could not save assessment", description: err?.message }),
  });

  const assignMutation = useMutation({
    mutationFn: () =>
      ihsanApi.createAssignment(activeStudent!.id, {
        paraNumber: selectedPara,
        portionText: assignPortion.trim(),
        privateNote: assignNote.trim(),
      }),
    onSuccess: () => {
      setAssignPortion("");
      setAssignNote("");
      queryClient.invalidateQueries({ queryKey: ["qari-students"] });
      toast({
        title: `Revision assigned for ${activeStudent!.displayName}`,
        description: `Para ${selectedPara} updated on their dashboard.`,
      });
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Could not assign revision", description: err?.message }),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  if (!activeStudent) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="No connected students to assess"
          description="Generate an invitation code in your Qari Circle to connect with a Hafiz first."
        />
      </div>
    );
  }

  const statuses: ParaStatus[] = PARAS.map(
    (p) => activeStudent.paras[p.number]?.status ?? "unassessed",
  );
  const paraMeta = PARAS.find((p) => p.number === selectedPara)!;

  function handleSaveAssessment(e: FormEvent) {
    e.preventDefault();
    assessMutation.mutate();
  }

  function handleAssign(e: FormEvent) {
    e.preventDefault();
    if (!assignPortion.trim()) return;
    assignMutation.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 md:px-8">
      <SectionHeader
        eyebrow="Teacher-led assessment"
        title="Listen, classify, and guide"
        arabic="تقييم الأجزاء"
        description="Select a connected student and Para to record qualitative observations and assign the next portion."
      />

      {/* Student Selector */}
      <div className="flex flex-wrap gap-2">
        {students.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedStudentId(s.id)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              activeStudent.id === s.id
                ? "bg-forest text-ivory"
                : "border border-[#D9D2BF] bg-card text-ink hover:bg-sage",
            )}
          >
            {s.displayName}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        {/* Left: 30-Para Compact Grid */}
        <section className="space-y-4 rounded-3xl border border-[#E3DFD3] bg-card p-5">
          <RetentionStrip statuses={statuses} label={`${activeStudent.displayName} 30 Paras`} />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {PARAS.map((p) => (
              <ParaTile
                key={p.number}
                number={p.number}
                arabic={p.arabic}
                transliteration={p.name}
                status={activeStudent.paras[p.number]?.status ?? "unassessed"}
                compact
                selected={selectedPara === p.number}
                onClick={() => setSelectedPara(p.number)}
              />
            ))}
          </div>
        </section>

        {/* Right: Assessment Form + Assignment Form */}
        <div className="space-y-6">
          <form
            onSubmit={handleSaveAssessment}
            className="space-y-4 rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
                  Assessing Para {paraMeta.number}
                </p>
                <h2 className="text-xl font-semibold text-forest">{paraMeta.name}</h2>
              </div>
              <span lang="ar" className="font-arabic text-2xl text-forest">
                {paraMeta.arabic}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {STATUS_ORDER.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition-colors",
                    status === s
                      ? "border-forest bg-sage text-forest ring-2 ring-forest/20"
                      : "border-[#E3DFD3] bg-ivory/70 text-ink hover:bg-sage/40",
                  )}
                >
                  <StatusGlyph status={s} size={11} /> {statusMeta[s].label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground">Tajwid</label>
                <textarea
                  rows={2}
                  value={tajwidNote}
                  onChange={(e) => setTajwidNote(e.target.value)}
                  placeholder="Madd, ghunnah, qalqalah observations…"
                  className="mt-1 w-full rounded-xl border border-[#D9D2BF] bg-ivory p-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground">Fluency</label>
                <textarea
                  rows={2}
                  value={fluencyNote}
                  onChange={(e) => setFluencyNote(e.target.value)}
                  placeholder="Pace, hesitations, transitions…"
                  className="mt-1 w-full rounded-xl border border-[#D9D2BF] bg-ivory p-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground">Mutashabihat</label>
                <textarea
                  rows={2}
                  value={mutashabihatNote}
                  onChange={(e) => setMutashabihatNote(e.target.value)}
                  placeholder="Similar ayat or crossovers…"
                  className="mt-1 w-full rounded-xl border border-[#D9D2BF] bg-ivory p-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground">Revision focus</label>
                <input
                  type="text"
                  value={revisionFocus}
                  onChange={(e) => setRevisionFocus(e.target.value)}
                  placeholder="One calm actionable focus for next time"
                  className="mt-1 w-full rounded-xl border border-[#D9D2BF] bg-ivory px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={assessMutation.isPending}
              data-testid="button-save-assessment"
              className="inline-flex min-h-10 w-full items-center justify-center rounded-full bg-forest px-5 text-sm font-semibold text-ivory disabled:opacity-50"
            >
              {assessMutation.isPending ? "Saving…" : `Save Para ${selectedPara} assessment`}
            </button>
          </form>

          {/* Personalized Next Portion Assignment */}
          <form
            onSubmit={handleAssign}
            className="space-y-3 rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
              Assign next revision (Para {selectedPara})
            </p>
            <input
              type="text"
              required
              value={assignPortion}
              onChange={(e) => setAssignPortion(e.target.value)}
              placeholder="Portion (e.g. First half, Al-A'raf 1–58)"
              className="w-full rounded-xl border border-[#D9D2BF] bg-ivory px-3.5 py-2.5 text-sm text-ink"
            />
            <textarea
              rows={2}
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="Optional private encouragement or focus note…"
              className="w-full rounded-xl border border-[#D9D2BF] bg-ivory p-2.5 text-sm text-ink"
            />
            <button
              type="submit"
              disabled={assignMutation.isPending || !assignPortion.trim()}
              data-testid="button-assign-portion"
              className="inline-flex min-h-10 w-full items-center justify-center rounded-full border border-forest bg-sage/60 px-5 text-sm font-semibold text-forest transition-colors hover:bg-sage disabled:opacity-50"
            >
              {assignMutation.isPending ? "Assigning…" : "Assign personalized portion"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
