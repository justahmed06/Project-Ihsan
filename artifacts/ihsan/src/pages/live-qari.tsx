import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import { CalendarPlus, CheckCircle2, Copy, KeyRound, Link2Off, PenLine, XCircle } from "lucide-react";
import { PARAS } from "@/data/paras";
import { ihsanApi } from "@/lib/api";
import type { ParaStatus } from "@/design-system/tokens";
import { SectionHeader } from "@/design-system/SectionHeader";
import { RetentionStrip } from "@/design-system/RetentionStrip";
import { SessionItem } from "@/design-system/SessionItem";
import { EmptyState } from "@/design-system/EmptyState";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function LiveQariDashboard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [schedulingFor, setSchedulingFor] = useState<string | null>(null);
  const [schedDate, setSchedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [schedTime, setSchedTime] = useState("06:30");
  const [schedPortion, setSchedPortion] = useState("");
  const [schedMode, setSchedMode] = useState<"Video call" | "In person">("Video call");
  const [schedUrl, setSchedUrl] = useState("");

  const studentsQuery = useQuery({
    queryKey: ["qari-students"],
    queryFn: ihsanApi.listQariStudents,
  });

  const invitesQuery = useQuery({
    queryKey: ["qari-invitations"],
    queryFn: ihsanApi.listInvitations,
  });

  const createInviteMutation = useMutation({
    mutationFn: () => ihsanApi.createInvitation(7),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["qari-invitations"] });
      toast({
        title: "Invitation code generated",
        description: `Share ${res.invitation.code} privately with one Hafiz (expires in 7 days).`,
      });
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Could not create code", description: err?.message }),
  });

  const revokeInviteMutation = useMutation({
    mutationFn: ihsanApi.revokeInvitation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["qari-invitations"] });
      toast({ title: "Invitation code revoked" });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: ihsanApi.disconnect,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["qari-students"] });
      toast({
        title: "Student disconnected",
        description: "Access was revoked immediately; the student keeps their revision history.",
      });
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: ({
      hafizId,
      payload,
    }: {
      hafizId: string;
      payload: Parameters<typeof ihsanApi.scheduleSession>[1];
    }) => ihsanApi.scheduleSession(hafizId, payload),
    onSuccess: () => {
      setSchedulingFor(null);
      setSchedPortion("");
      setSchedUrl("");
      queryClient.invalidateQueries({ queryKey: ["qari-students"] });
      toast({ title: "Sitting scheduled", description: "Visible privately to you and your student." });
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Could not schedule sitting", description: err?.message }),
  });

  const updateSessionMutation = useMutation({
    mutationFn: ({ sessionId, status }: { sessionId: string; status: "completed" | "cancelled" }) =>
      ihsanApi.updateSession(sessionId, { status }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["qari-students"] });
      toast({
        title: vars.status === "completed" ? "Sitting marked completed" : "Sitting cancelled",
        description:
          vars.status === "completed"
            ? "The sitting has been archived as completed."
            : "The scheduled sitting has been cancelled.",
      });
    },
    onError: (err: any) =>
      toast({ variant: "destructive", title: "Could not update sitting", description: err?.message }),
  });

  function handleSchedule(e: FormEvent, hafizId: string) {
    e.preventDefault();
    scheduleMutation.mutate({
      hafizId,
      payload: {
        scheduledDate: schedDate,
        scheduledTime: schedTime,
        portionText: schedPortion.trim(),
        mode: schedMode,
        meetingUrl: schedMode === "Video call" ? schedUrl.trim() : null,
      },
    });
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      toast({ title: "Copied invitation code", description: code });
    } catch {
      toast({ title: "Code ready to copy", description: code });
    }
  }

  const students = studentsQuery.data?.students ?? [];
  const invitations = invitesQuery.data?.invitations ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 md:px-8">
      <SectionHeader
        eyebrow="Qari circle"
        title="Your connected Huffaz"
        arabic="حلقة القارئ"
        description="Invite students with single-use codes, listen to their Paras, and schedule private sittings with external meeting links."
        action={
          <Link
            href="/privacy"
            data-testid="link-qari-privacy"
            className="inline-flex min-h-9 items-center rounded-full border border-[#D9D2BF] bg-card px-3.5 text-xs font-semibold text-forest transition-colors hover:bg-sage"
          >
            Privacy Notice
          </Link>
        }
      />

      {/* Invitation Codes Panel */}
      <section className="space-y-4 rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
              <KeyRound className="h-3.5 w-3.5" aria-hidden /> Single-use invitation codes
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Each code connects one Hafiz to your circle and expires automatically after 7 days.
            </p>
          </div>
          <button
            type="button"
            disabled={createInviteMutation.isPending}
            data-testid="button-generate-invite"
            onClick={() => createInviteMutation.mutate()}
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full bg-forest px-5 text-sm font-semibold text-ivory transition-opacity hover:opacity-95 disabled:opacity-50"
          >
            {createInviteMutation.isPending ? "Generating…" : "Generate invitation code"}
          </button>
        </div>

        {invitations.length > 0 && (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {invitations.slice(0, 6).map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[#E3DFD3] bg-ivory/80 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-semibold text-forest">{inv.code}</p>
                  <p className="text-xs text-muted-foreground">
                    {inv.status} · expires {format(parseISO(inv.expiresAt), "d MMM")}
                  </p>
                </div>
                {inv.status === "active" && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Copy ${inv.code}`}
                      onClick={() => copyCode(inv.code)}
                      className="rounded-full p-2 text-forest hover:bg-sage"
                    >
                      <Copy className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Revoke ${inv.code}`}
                      onClick={() => revokeInviteMutation.mutate(inv.id)}
                      className="rounded-full p-2 text-clay hover:bg-clay-tint"
                    >
                      <XCircle className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Connected Students List */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-forest">
          Active students ({students.length})
        </h2>

        {studentsQuery.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-48 rounded-3xl" />
            <Skeleton className="h-48 rounded-3xl" />
          </div>
        ) : students.length === 0 ? (
          <EmptyState
            title="No students connected yet"
            description="Generate an invitation code above and share it privately with a Hafiz to begin."
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {students.map((s) => {
              const statuses: ParaStatus[] = PARAS.map(
                (p) => s.paras[p.number]?.status ?? "unassessed",
              );
              const isScheduling = schedulingFor === s.id;
              return (
                <article
                  key={s.id}
                  className="space-y-4 rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-forest">{s.displayName}</h3>
                      <p className="text-xs text-muted-foreground">
                        {[s.city, s.focusTag].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/app/assess/${s.id}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-forest px-3.5 text-xs font-semibold text-ivory"
                      >
                        <PenLine className="h-3.5 w-3.5" aria-hidden /> Assess Paras
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSchedulingFor(isScheduling ? null : s.id)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#D9D2BF] px-3.5 text-xs font-semibold text-forest hover:bg-sage"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" aria-hidden /> Schedule
                      </button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Disconnect ${s.displayName}`}
                            className="inline-flex min-h-9 items-center rounded-full border border-[#D9D2BF] px-2.5 text-clay hover:bg-clay-tint"
                          >
                            <Link2Off className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-3xl bg-card">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="text-forest">
                              Disconnect {s.displayName}?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Your access to {s.displayName}&apos;s records will end immediately. Their revision history
                              stays preserved on their account.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="rounded-full bg-clay text-ivory hover:bg-clay/90"
                              onClick={() => disconnectMutation.mutate(s.linkId)}
                            >
                              Disconnect
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>

                  <RetentionStrip statuses={statuses} label={`${s.displayName} 30 Paras`} />

                  {s.activeAssignment && (
                    <div className="rounded-2xl border border-[#E3DFD3] bg-ivory/70 px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-forest">
                        Assigned: Para {s.activeAssignment.paraNumber} · {s.activeAssignment.portionText}
                      </span>
                    </div>
                  )}

                  {isScheduling && (
                    <form
                      onSubmit={(e) => handleSchedule(e, s.id)}
                      className="space-y-3 rounded-2xl border border-[#D9D2BF] bg-ivory p-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                        Schedule private sitting
                      </p>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="date"
                          required
                          value={schedDate}
                          onChange={(e) => setSchedDate(e.target.value)}
                          className="rounded-xl border border-[#D9D2BF] bg-card px-3 py-2 text-sm text-ink"
                        />
                        <input
                          type="time"
                          required
                          value={schedTime}
                          onChange={(e) => setSchedTime(e.target.value)}
                          className="rounded-xl border border-[#D9D2BF] bg-card px-3 py-2 text-sm text-ink"
                        />
                      </div>
                      <input
                        type="text"
                        required
                        value={schedPortion}
                        onChange={(e) => setSchedPortion(e.target.value)}
                        placeholder="Portion (e.g. Para 8 · Al-A'raf 1–58)"
                        className="w-full rounded-xl border border-[#D9D2BF] bg-card px-3 py-2 text-sm text-ink"
                      />
                      <select
                        value={schedMode}
                        onChange={(e) => setSchedMode(e.target.value as "Video call" | "In person")}
                        className="w-full rounded-xl border border-[#D9D2BF] bg-card px-3 py-2 text-sm text-ink"
                      >
                        <option value="Video call">Video call (external HTTPS link)</option>
                        <option value="In person">In person</option>
                      </select>
                      {schedMode === "Video call" && (
                        <input
                          type="url"
                          required
                          value={schedUrl}
                          onChange={(e) => setSchedUrl(e.target.value)}
                          placeholder="https://meet.google.com/... or https://zoom.us/j/..."
                          className="w-full rounded-xl border border-[#D9D2BF] bg-card px-3 py-2 text-sm text-ink"
                        />
                      )}
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSchedulingFor(null)}
                          className="rounded-full border border-[#D9D2BF] px-4 py-1.5 text-xs font-semibold text-ink"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={scheduleMutation.isPending}
                          className="rounded-full bg-forest px-4 py-1.5 text-xs font-semibold text-ivory"
                        >
                          {scheduleMutation.isPending ? "Saving…" : "Save sitting"}
                        </button>
                      </div>
                    </form>
                  )}

                  {s.upcomingSessions.length > 0 && (
                    <section aria-label="Upcoming private sittings" className="space-y-2.5">
                      {s.upcomingSessions.map((sess) => (
                        <div key={sess.id} className="space-y-1.5">
                          <SessionItem
                            date={sess.scheduledDate}
                            time={sess.scheduledTime}
                            title={sess.portionText}
                            subtitle={sess.meetingUrl ? "External meeting link attached" : "In person"}
                            mode={sess.mode}
                          />
                          <div className="flex flex-wrap items-center gap-2 pl-1">
                            <button
                              type="button"
                              disabled={updateSessionMutation.isPending}
                              data-testid={`button-session-complete-${sess.id}`}
                              onClick={() =>
                                updateSessionMutation.mutate({ sessionId: sess.id, status: "completed" })
                              }
                              className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-sage px-3 text-xs font-semibold text-forest transition-colors hover:bg-sage/80 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Mark completed
                            </button>
                            <button
                              type="button"
                              disabled={updateSessionMutation.isPending}
                              data-testid={`button-session-cancel-${sess.id}`}
                              onClick={() =>
                                updateSessionMutation.mutate({ sessionId: sess.id, status: "cancelled" })
                              }
                              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#D9D2BF] px-3 text-xs font-semibold text-clay transition-colors hover:bg-clay-tint disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden /> Cancel
                            </button>
                          </div>
                        </div>
                      ))}
                    </section>
                  )}

                  {s.latestCompletedSession && (
                    <section aria-label="Latest completed sitting" className="border-t border-[#E3DFD3] pt-4">
                      <SessionItem
                        date={s.latestCompletedSession.scheduledDate}
                        time={s.latestCompletedSession.scheduledTime}
                        title={s.latestCompletedSession.portionText}
                        subtitle="Completed"
                        mode={s.latestCompletedSession.mode}
                      />
                    </section>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
