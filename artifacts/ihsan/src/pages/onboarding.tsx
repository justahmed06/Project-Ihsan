import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, GraduationCap, ShieldCheck } from "lucide-react";
import { ihsanApi, type UserRole } from "@/lib/api";
import { FOCUS_TAGS } from "@/state/ihsan-store";
import { Ornament } from "@/design-system/SectionHeader";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function OnboardingPage() {
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const defaultName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "";

  const [role, setRole] = useState<UserRole>("hafiz");
  const [displayName, setDisplayName] = useState(defaultName);
  const [city, setCity] = useState("");
  const [focusTag, setFocusTag] = useState<(typeof FOCUS_TAGS)[number]>("Fluency");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) {
      toast({ variant: "destructive", title: "Enter your display name" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await ihsanApi.completeOnboarding({
        role,
        displayName: displayName.trim(),
        city: city.trim(),
        focusTag,
      });
      await queryClient.invalidateQueries({ queryKey: ["ihsan-me"] });
      toast({
        title: `Welcome, ${res.user.displayName}`,
        description:
          res.user.role === "qari"
            ? "Your Qari circle is ready. Generate an invitation code to connect with students."
            : "Your private Strength Map is ready. Redeem your Qari's invitation code whenever you wish.",
      });
      setLocation(res.user.role === "qari" ? "/app/qari" : "/app/hafiz");
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Could not complete onboarding",
        description: err?.message ?? "Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:px-8">
      <div className="rounded-3xl border border-[#E3DFD3] bg-card p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
          <Ornament size={14} /> One-time account setup
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest sm:text-3xl">
          How will you use Project Ihsan?
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Choose your role below. For v1.0, each account holds one dedicated role so permissions and private records stay
          strictly separated.
        </p>

        <div
          data-testid="text-onboarding-qari-disclaimer"
          className="mt-4 rounded-2xl border border-[#E3DFD3] bg-ivory/80 p-3.5 text-xs leading-relaxed text-muted-foreground"
        >
          Qari accounts are self-declared. Project Ihsan does not independently verify a Qari&apos;s identity, ijazah or
          qualifications.{" "}
          <Link
            href="/privacy"
            data-testid="link-onboarding-privacy"
            className="font-semibold text-forest underline underline-offset-4 hover:opacity-80"
          >
            Privacy Notice
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Account role">
            <button
              type="button"
              role="radio"
              aria-checked={role === "hafiz"}
              data-testid="role-option-hafiz"
              onClick={() => setRole("hafiz")}
              className={cn(
                "flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors",
                role === "hafiz"
                  ? "border-forest bg-sage/60 ring-2 ring-forest/20"
                  : "border-[#E3DFD3] bg-ivory/60 hover:bg-sage/30",
              )}
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest text-ivory">
                <BookOpen className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-base font-semibold text-forest">Hafiz (Student)</span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                Track your 30-Para Strength Map, connect privately with one Qari via invitation code, and keep personal
                reflections.
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={role === "qari"}
              data-testid="role-option-qari"
              onClick={() => setRole("qari")}
              className={cn(
                "flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors",
                role === "qari"
                  ? "border-forest bg-sage/60 ring-2 ring-forest/20"
                  : "border-[#E3DFD3] bg-ivory/60 hover:bg-sage/30",
              )}
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest text-ivory">
                <GraduationCap className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-base font-semibold text-forest">Qari (Teacher)</span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                Invite Huffaz with single-use codes, assess all 30 Paras, assign tailored revision portions, and
                schedule sittings.
              </span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onboard-name" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Display name
              </label>
              <input
                id="onboard-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={role === "qari" ? "Qari Usman Tariq" : "Bilal Ahmad"}
                className="mt-1.5 w-full rounded-xl border border-[#D9D2BF] bg-ivory px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              />
            </div>

            <div>
              <label htmlFor="onboard-city" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                City (optional)
              </label>
              <input
                id="onboard-city"
                type="text"
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Leicester, Lahore, London"
                className="mt-1.5 w-full rounded-xl border border-[#D9D2BF] bg-ivory px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              />
            </div>
          </div>

          {role === "hafiz" && (
            <div>
              <label htmlFor="onboard-focus" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Current revision focus
              </label>
              <select
                id="onboard-focus"
                value={focusTag}
                onChange={(e) => setFocusTag(e.target.value as (typeof FOCUS_TAGS)[number])}
                className="mt-1.5 w-full rounded-xl border border-[#D9D2BF] bg-ivory px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              >
                {FOCUS_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-2xl border border-[#E3DFD3] bg-ivory/70 p-3.5 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
            <span>
              Your records remain strictly private. Teachers only see connected students, and personal reflections are
              never shared.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            data-testid="button-complete-onboarding"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-forest px-6 text-sm font-semibold text-ivory transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? "Setting up your account…" : `Continue as ${role === "qari" ? "Qari" : "Hafiz"}`}
          </button>
        </form>
      </div>
    </div>
  );
}
