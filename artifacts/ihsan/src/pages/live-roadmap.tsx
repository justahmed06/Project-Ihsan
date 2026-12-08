import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { differenceInDays, format, parseISO } from "date-fns";
import { CheckCircle2, Circle, Lock, Plus, Trash2 } from "lucide-react";
import { PARAS } from "@/data/paras";
import { ihsanApi } from "@/lib/api";
import { SectionHeader } from "@/design-system/SectionHeader";
import { EmptyState } from "@/design-system/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function LiveRoadmapPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [weekOffset, setWeekOffset] = useState<0 | 1>(0);
  const [dayLabel, setDayLabel] = useState("Monday");
  const [paraNumber, setParaNumber] = useState(1);
  const [portionText, setPortionText] = useState("");
  const [reflectionText, setReflectionText] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["hafiz-overview"],
    queryFn: ihsanApi.getHafizOverview,
  });

  const addItemMutation = useMutation({
    mutationFn: ihsanApi.addRoadmapItem,
    onSuccess: () => {
      setPortionText("");
      queryClient.invalidateQueries({ queryKey: ["hafiz-overview"] });
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Could not add item", description: err?.message }),
  });

  const toggleItemMutation = useMutation({
    mutationFn: ({ id, prepared }: { id: string; prepared: boolean }) =>
      ihsanApi.toggleRoadmapItem(id, prepared),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["hafiz-overview"] }),
  });

  const deleteItemMutation = useMutation({
    mutationFn: ihsanApi.deleteRoadmapItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["hafiz-overview"] }),
  });

  const addReflectionMutation = useMutation({
    mutationFn: ihsanApi.addReflection,
    onSuccess: () => {
      setReflectionText("");
      queryClient.invalidateQueries({ queryKey: ["hafiz-overview"] });
      toast({ title: "Private reflection saved", description: "Visible only to you." });
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Could not save reflection", description: err?.message }),
  });

  const deleteReflectionMutation = useMutation({
    mutationFn: ihsanApi.deleteReflection,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["hafiz-overview"] }),
  });

  const updateRamadanMutation = useMutation({
    mutationFn: (ramadanStartDate: string) => ihsanApi.updateProfile({ ramadanStartDate }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["hafiz-overview"] }),
  });

  if (isLoading || !data) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 md:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-56 w-full rounded-3xl" />
      </div>
    );
  }

  const weekItems = data.roadmap.filter((r) => r.weekOffset === weekOffset);
  const daysUntilRamadan = Math.max(
    1,
    differenceInDays(parseISO(data.profile.ramadanStartDate), new Date()),
  );
  const parasNeedingCare = Object.values(data.paras).filter(
    (p) => p.status === "weak" || p.status === "revise",
  ).length;
  const weeksLeft = Math.max(1, Math.ceil(daysUntilRamadan / 7));

  function handleAddRoadmap(e: FormEvent) {
    e.preventDefault();
    if (!portionText.trim()) return;
    addItemMutation.mutate({
      weekOffset,
      dayLabel,
      paraNumber,
      portionText: portionText.trim(),
    });
  }

  function handleAddReflection(e: FormEvent) {
    e.preventDefault();
    if (!reflectionText.trim()) return;
    addReflectionMutation.mutate(reflectionText.trim());
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 md:px-8">
      <SectionHeader
        eyebrow="Personal revision roadmap"
        title="Steady weekly preparation"
        arabic="خطة المراجعة"
        description="Plan calm daily portions ahead of your sittings and keep personal reflections visible only to you."
      />

      {/* Ramadan Preparation Pace */}
      <section className="rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
              Ramadan preparation pace
            </p>
            <p className="mt-1 text-lg font-semibold text-forest">
              {daysUntilRamadan} days ({weeksLeft} weeks) until Ramadan
            </p>
            <p className="text-sm text-muted-foreground">
              {parasNeedingCare > 0
                ? `${parasNeedingCare} Paras currently marked Revise or Weak — roughly ${Math.max(1, Math.ceil(parasNeedingCare / weeksLeft))} per week at a calm pace.`
                : "No Paras currently marked Revise or Weak. Maintain a quiet steady cycle."}
            </p>
          </div>
          <div>
            <label htmlFor="ramadan-date" className="block text-xs font-semibold text-muted-foreground">
              Target Ramadan start
            </label>
            <input
              id="ramadan-date"
              type="date"
              value={data.profile.ramadanStartDate}
              onChange={(e) => e.target.value && updateRamadanMutation.mutate(e.target.value)}
              className="mt-1 rounded-xl border border-[#D9D2BF] bg-ivory px-3 py-2 text-sm text-ink"
            />
          </div>
        </div>
      </section>

      {/* Weekly Plan */}
      <section className="space-y-5 rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-forest">Weekly checklist</h2>
          <div className="flex gap-2">
            {([0, 1] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeekOffset(w)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  weekOffset === w ? "bg-forest text-ivory" : "bg-ivory text-ink hover:bg-sage",
                )}
              >
                {w === 0 ? "This week" : "Next week"}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddRoadmap} className="grid gap-2.5 sm:grid-cols-[120px_120px_1fr_auto]">
          <select
            value={dayLabel}
            onChange={(e) => setDayLabel(e.target.value)}
            aria-label="Day of week"
            className="rounded-xl border border-[#D9D2BF] bg-ivory px-3 py-2 text-sm text-ink"
          >
            {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={paraNumber}
            onChange={(e) => setParaNumber(Number(e.target.value))}
            aria-label="Para number"
            className="rounded-xl border border-[#D9D2BF] bg-ivory px-3 py-2 text-sm text-ink"
          >
            {PARAS.map((p) => (
              <option key={p.number} value={p.number}>
                Para {p.number}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={portionText}
            onChange={(e) => setPortionText(e.target.value)}
            placeholder="e.g. First half aloud after Fajr"
            className="rounded-xl border border-[#D9D2BF] bg-ivory px-3.5 py-2 text-sm text-ink"
          />
          <button
            type="submit"
            disabled={addItemMutation.isPending || !portionText.trim()}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-forest px-4 text-sm font-semibold text-ivory disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden /> Add
          </button>
        </form>

        {weekItems.length > 0 ? (
          <ul className="space-y-2">
            {weekItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E3DFD3] bg-ivory/70 px-4 py-3"
              >
                <button
                  type="button"
                  onClick={() =>
                    toggleItemMutation.mutate({ id: item.id, prepared: !item.prepared })
                  }
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  {item.prepared ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-forest" aria-hidden />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-forest">
                      {item.dayLabel} · Para {item.paraNumber}
                    </span>
                    <span
                      className={cn(
                        "block truncate text-xs text-muted-foreground",
                        item.prepared && "line-through",
                      )}
                    >
                      {item.portionText}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Delete roadmap item"
                  onClick={() => deleteItemMutation.mutate(item.id)}
                  className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-clay-tint hover:text-clay"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No portions planned for this week"
            description="Add a small daily portion above to keep your revision steady."
          />
        )}
      </section>

      {/* Strictly Private Personal Reflections */}
      <section className="space-y-4 rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
          <Lock className="h-3.5 w-3.5" aria-hidden /> Strictly private to you — never shared with any Qari
        </div>
        <form onSubmit={handleAddReflection} className="space-y-3">
          <textarea
            rows={3}
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
            placeholder="Write a quiet note on today's revision…"
            data-testid="input-reflection"
            className="w-full rounded-2xl border border-[#D9D2BF] bg-ivory p-3.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
          />
          <button
            type="submit"
            disabled={addReflectionMutation.isPending || !reflectionText.trim()}
            data-testid="button-save-reflection"
            className="inline-flex min-h-10 items-center rounded-full bg-forest px-5 text-sm font-semibold text-ivory disabled:opacity-50"
          >
            Save private reflection
          </button>
        </form>

        {data.reflections.length > 0 ? (
          <ul className="space-y-2.5 pt-2">
            {data.reflections.map((r) => (
              <li
                key={r.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E3DFD3] bg-ivory/70 p-4"
              >
                <div className="space-y-1">
                  <p className="text-sm leading-relaxed text-ink">{r.bodyText}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(parseISO(r.createdAt), "d MMM yyyy · HH:mm")}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Delete reflection"
                  onClick={() => deleteReflectionMutation.mutate(r.id)}
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-clay-tint hover:text-clay"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No private reflections yet.</p>
        )}
      </section>
    </div>
  );
}
