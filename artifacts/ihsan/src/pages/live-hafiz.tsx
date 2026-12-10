import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ExternalLink, KeyRound, Link2Off, Lock, UserCheck } from "lucide-react";
import { PARAS } from "@/data/paras";
import { ihsanApi } from "@/lib/api";
import { STATUS_ORDER, statusMeta, type ParaStatus } from "@/design-system/tokens";
import { SectionHeader } from "@/design-system/SectionHeader";
import { StatusBadge } from "@/design-system/StatusBadge";
import { ParaTile } from "@/design-system/ParaTile";
import { RetentionStrip } from "@/design-system/RetentionStrip";
import { PrivateNote } from "@/design-system/PrivateNote";
import { SessionItem } from "@/design-system/SessionItem";
import { EmptyState } from "@/design-system/EmptyState";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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
import { cn } from "@/lib/utils";

export default function LiveHafizDashboard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = useState<ParaStatus | "all">("all");
  const [openPara, setOpenPara] = useState<number | null>(null);
  const [inviteCode, setInviteCode] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["hafiz-overview"],
    queryFn: ihsanApi.getHafizOverview,
  });

  const redeemMutation = useMutation({
    mutationFn: (code: string) => ihsanApi.redeemInvitation(code),
    onSuccess: (res) => {
      setInviteCode("");
      queryClient.invalidateQueries({ queryKey: ["hafiz-overview"] });
      toast({
        title: `Connected with ${res.connection.qari.displayName}`,
        description: "Your Qari can now listen, assess your 30 Paras, and schedule sittings.",
      });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Could not redeem code",
        description: err?.message ?? "Please check the code and try again.",
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: (linkId: string) => ihsanApi.disconnect(linkId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hafiz-overview"] });
      toast({
        title: "Disconnected from Qari",
        description: "Teacher access was revoked immediately. All your Para history and notes remain preserved.",
      });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Could not disconnect",
        description: err?.message ?? "Please try again.",
      });
    },
  });

  function handleRedeem(e: FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    redeemMutation.mutate(inviteCode.trim());
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28 w-full rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Could not load your Strength Map"
          description={(error as Error)?.message ?? "Please refresh the page to try again."}
        />
      </div>
    );
  }

  const statuses: ParaStatus[] = PARAS.map((p) => data.paras[p.number]?.status ?? "unassessed");
  const filteredParas = PARAS.filter((p) =>
    filter === "all" ? true : (data.paras[p.number]?.status ?? "unassessed") === filter,
  );
  const selectedParaMeta = openPara ? PARAS.find((p) => p.number === openPara) : null;
  const selectedRecord = openPara ? data.paras[openPara] : null;
  const upcomingSessions = data.sessions.filter((s) => s.status === "scheduled");
  const latestCompletedSession = data.sessions.filter((s) => s.status === "completed").at(-1);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 md:px-8">
      <SectionHeader
        eyebrow="Hafiz workspace"
        title={`Assalamu alaikum, ${data.profile.displayName}`}
        arabic="أجزاء القرآن"
        description="Your thirty-Para Strength Map updates only when your Qari listens. Personal reflections and history remain yours."
        action={
          <Link
            href="/privacy"
            data-testid="link-hafiz-privacy"
            className="inline-flex min-h-9 items-center rounded-full border border-[#D9D2BF] bg-card px-3.5 text-xs font-semibold text-forest transition-colors hover:bg-sage"
          >
            Privacy Notice
          </Link>
        }
      />

      {/* Consent-Based Qari Connection Card */}
      <section className="rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6">
        {data.activeConnection ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-sage text-forest">
                <UserCheck className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
                  Active Qari connection
                </p>
                <p className="mt-0.5 text-lg font-semibold text-forest">
                  {data.activeConnection.qari.displayName}
                  {data.activeConnection.qari.city ? ` · ${data.activeConnection.qari.city}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  Connected since {format(parseISO(data.activeConnection.connectedAt), "d MMM yyyy")} · One active Qari
                  per Hafiz
                </p>
              </div>
            </div>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  data-testid="button-hafiz-disconnect"
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-[#D9D2BF] px-4 text-xs font-semibold text-clay transition-colors hover:bg-clay-tint"
                >
                  <Link2Off className="h-3.5 w-3.5" aria-hidden /> Disconnect Qari
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl bg-card">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-forest">Disconnect from {data.activeConnection.qari.displayName}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Teacher access to your records will be revoked immediately. Your 30-Para assessment history, past
                    notes, and personal reflections will remain safely preserved on your account.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-full">Stay connected</AlertDialogCancel>
                  <AlertDialogAction
                    data-testid="button-confirm-disconnect"
                    className="rounded-full bg-clay text-ivory hover:bg-clay/90"
                    onClick={() => disconnectMutation.mutate(data.activeConnection!.linkId)}
                  >
                    Disconnect now
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        ) : (
          <form onSubmit={handleRedeem} className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
                <KeyRound className="h-3.5 w-3.5" aria-hidden /> Connect with your Qari
              </p>
              <p className="text-sm text-muted-foreground">
                Ask your Qari for a single-use invitation code to share your 30-Para Strength Map privately.
              </p>
              <p
                data-testid="text-hafiz-trust-notice"
                className="text-xs font-medium text-forest"
              >
                Only connect with a Qari you know and trust.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="IHSAN-XXXX-XXXX"
                aria-label="Qari invitation code"
                data-testid="input-invite-code"
                className="min-h-10 rounded-full border border-[#D9D2BF] bg-ivory px-4 font-mono text-sm uppercase tracking-wider text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              />
              <button
                type="submit"
                disabled={redeemMutation.isPending || !inviteCode.trim()}
                data-testid="button-redeem-code"
                className="inline-flex min-h-10 items-center justify-center rounded-full bg-forest px-5 text-sm font-semibold text-ivory transition-opacity hover:opacity-95 disabled:opacity-50"
              >
                {redeemMutation.isPending ? "Connecting…" : "Redeem code"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Active Assignment + Upcoming Sittings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">Next revision portion</p>
          {data.activeAssignment ? (
            <div className="mt-3 space-y-3">
              <h2 className="text-xl font-semibold text-forest">
                Para {data.activeAssignment.paraNumber} · {data.activeAssignment.portionText}
              </h2>
              {data.activeAssignment.privateNote && (
                <PrivateNote label="Guidance from your Qari" author={data.activeAssignment.qariName}>
                  {data.activeAssignment.privateNote}
                </PrivateNote>
              )}
            </div>
          ) : (
            <div className="mt-3">
              <EmptyState
                title="No active revision assignment"
                description="Once your Qari assigns your next portion, it will appear here."
              />
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">Upcoming private sittings</p>
          <section aria-label="Upcoming private sittings" className="mt-3 space-y-3">
            {upcomingSessions.length > 0 ? (
              upcomingSessions.map((s) => (
                <div key={s.id} className="space-y-2">
                  <SessionItem
                    date={s.scheduledDate}
                    time={s.scheduledTime}
                    title={s.portionText}
                    subtitle={`with ${s.qariName}`}
                    mode={s.mode}
                  />
                  {s.meetingUrl && (
                    <a
                      href={s.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3.5 py-1.5 text-xs font-semibold text-forest transition-colors hover:bg-sage/80"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Join external meeting
                    </a>
                  )}
                </div>
              ))
            ) : (
              <EmptyState
                title="No scheduled sittings yet"
                description="Your Qari can schedule your next recitation sitting with an external meeting link."
              />
            )}
          </section>
          {latestCompletedSession && (
            <section aria-label="Latest completed sitting" className="mt-4 border-t border-[#E3DFD3] pt-4">
              <SessionItem
                date={latestCompletedSession.scheduledDate}
                time={latestCompletedSession.scheduledTime}
                title={latestCompletedSession.portionText}
                subtitle={`Completed · with ${latestCompletedSession.qariName}`}
                mode={latestCompletedSession.mode}
              />
            </section>
          )}
        </section>
      </div>

      {/* 30-Para Strength Map */}
      <section className="space-y-5 rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6">
        <RetentionStrip statuses={statuses} label="Your thirty Paras" />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
              filter === "all" ? "bg-forest text-ivory" : "bg-ivory text-ink hover:bg-sage",
            )}
          >
            All 30
          </button>
          {STATUS_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                filter === s ? "bg-forest text-ivory" : "bg-ivory text-ink hover:bg-sage",
              )}
            >
              {statusMeta[s].label} ({statuses.filter((x) => x === s).length})
            </button>
          ))}
        </div>

        {filteredParas.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {filteredParas.map((p) => {
              const rec = data.paras[p.number];
              return (
                <ParaTile
                  key={p.number}
                  number={p.number}
                  arabic={p.arabic}
                  transliteration={p.name}
                  status={rec?.status ?? "unassessed"}
                  selected={openPara === p.number}
                  onClick={() => setOpenPara(p.number)}
                />
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No Paras match that filter"
            description="Switch back to All 30 to view your full Strength Map."
          />
        )}
      </section>

      {/* Para Detail Sheet */}
      <Sheet open={openPara !== null} onOpenChange={(o) => !o && setOpenPara(null)}>
        <SheetContent side="right" className="overflow-y-auto bg-card">
          {selectedParaMeta && selectedRecord && (
            <>
              <SheetHeader>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
                  Para {selectedParaMeta.number}
                </p>
                <SheetTitle className="flex items-baseline justify-between gap-2 pr-6 text-forest">
                  <span>{selectedParaMeta.name}</span>
                  <span lang="ar" className="font-arabic text-2xl">
                    {selectedParaMeta.arabic}
                  </span>
                </SheetTitle>
                <SheetDescription>
                  {selectedParaMeta.range}
                  {selectedRecord.lastHeardAt
                    ? ` · Last heard ${format(parseISO(selectedRecord.lastHeardAt), "d MMM yyyy")}`
                    : " · Not yet assessed"}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-5 space-y-4">
                <StatusBadge status={selectedRecord.status} showArabic />

                {selectedRecord.focus && (
                  <PrivateNote
                    label="Revision focus"
                    author={selectedRecord.assessedByQariName ?? undefined}
                  >
                    {selectedRecord.focus}
                  </PrivateNote>
                )}

                <div className="space-y-3 rounded-2xl border border-[#E3DFD3] bg-ivory/70 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Lock className="h-3.5 w-3.5 text-gold" aria-hidden /> Private Qari observations
                  </p>
                  {selectedRecord.feedback.tajwid ||
                  selectedRecord.feedback.fluency ||
                  selectedRecord.feedback.mutashabihat ? (
                    <dl className="space-y-2.5 text-sm">
                      {selectedRecord.feedback.tajwid && (
                        <div>
                          <dt className="text-xs font-semibold text-forest">Tajwid</dt>
                          <dd className="text-ink">{selectedRecord.feedback.tajwid}</dd>
                        </div>
                      )}
                      {selectedRecord.feedback.fluency && (
                        <div>
                          <dt className="text-xs font-semibold text-forest">Fluency</dt>
                          <dd className="text-ink">{selectedRecord.feedback.fluency}</dd>
                        </div>
                      )}
                      {selectedRecord.feedback.mutashabihat && (
                        <div>
                          <dt className="text-xs font-semibold text-forest">Mutashabihat</dt>
                          <dd className="text-ink">{selectedRecord.feedback.mutashabihat}</dd>
                        </div>
                      )}
                    </dl>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No written observations recorded for this Para yet.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
