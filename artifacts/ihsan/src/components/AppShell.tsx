import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth, useClerk } from "@clerk/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Compass,
  Home,
  LogIn,
  LogOut,
  Map,
  Palette,
  PenLine,
  RotateCcw,
  Users,
} from "lucide-react";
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
import { DemoBanner } from "@/design-system/DemoBanner";
import { Ornament } from "@/design-system/SectionHeader";
import { useIhsan } from "@/state/ihsan-store";
import { ihsanApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const DEMO_NAV = [
  { href: "/", label: "Welcome", short: "Home", icon: Home, group: "" },
  { href: "/hafiz", label: "Strength Map", short: "Map", icon: Map, group: "Hafiz" },
  { href: "/hafiz/roadmap", label: "Roadmap", short: "Roadmap", icon: Compass, group: "Hafiz" },
  { href: "/qari", label: "Circle", short: "Circle", icon: Users, group: "Qari" },
  { href: "/qari/assess", label: "Assess", short: "Assess", icon: PenLine, group: "Qari" },
  { href: "/design-system", label: "Design System", short: "System", icon: Palette, group: "" },
];

const HAFIZ_LIVE_NAV = [
  { href: "/app/hafiz", label: "Strength Map", short: "Map", icon: Map },
  { href: "/app/roadmap", label: "Roadmap & Reflections", short: "Roadmap", icon: Compass },
];

const QARI_LIVE_NAV = [
  { href: "/app/qari", label: "My Circle", short: "Circle", icon: Users },
  { href: "/app/assess", label: "Assess Paras", short: "Assess", icon: PenLine },
];

function isActive(loc: string, href: string) {
  if (href === "/") return loc === "/";
  if (href === "/hafiz" || href === "/qari" || href === "/app/hafiz" || href === "/app/qari") {
    return loc === href;
  }
  return loc.startsWith(href);
}

function ResetDemo() {
  const { reset } = useIhsan();
  const { toast } = useToast();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          data-testid="button-reset-demo"
          aria-label="Reset demo data"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#D9D2BF] px-3 text-xs font-semibold text-forest transition-colors hover:bg-sage"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          <span className="hidden sm:inline">Reset Demo</span>
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-3xl bg-card">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-forest">Return to the original sample?</AlertDialogTitle>
          <AlertDialogDescription>
            Assessments, prepared portions and reflections made in this demo prototype will be replaced with the
            fictional starting data. Real accounts are unaffected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Keep my changes</AlertDialogCancel>
          <AlertDialogAction
            data-testid="button-confirm-reset"
            className="rounded-full bg-forest text-ivory hover:bg-forest/90"
            onClick={() => {
              reset();
              toast({ title: "Demo restored", description: "The fictional sample data is back to its starting state." });
            }}
          >
            Reset demo
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: ["ihsan-me"],
    queryFn: ihsanApi.getMe,
    enabled: Boolean(isLoaded && isSignedIn),
  });

  const liveUser = isSignedIn ? meQuery.data?.user ?? null : null;
  const isLiveRoute = loc.startsWith("/app/") || loc === "/onboarding" || loc === "/portal";
  const isAuthRoute = loc.startsWith("/sign-in") || loc.startsWith("/sign-up");
  const isInfoRoute = loc === "/privacy";
  const isDemoRoute = !isLiveRoute && !isAuthRoute && !isInfoRoute;

  const liveNav =
    liveUser?.role === "qari"
      ? QARI_LIVE_NAV
      : liveUser?.role === "hafiz"
        ? HAFIZ_LIVE_NAV
        : [];

  async function handleSignOut() {
    queryClient.clear();
    await signOut({ redirectUrl: basePath || "/" });
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ivory"
      >
        Skip to main content
      </a>

      {isDemoRoute && <DemoBanner />}

      <header className="sticky top-0 z-40 border-b border-[#E3DFD3] bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-8">
          <Link
            href={liveUser ? (liveUser.role === "qari" ? "/app/qari" : "/app/hafiz") : "/"}
            className="flex shrink-0 items-center gap-2.5"
            data-testid="link-logo"
            aria-label="Project Ihsan home"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest">
              <Ornament size={18} />
            </span>
            <span className="leading-none">
              <span className="block text-sm font-semibold tracking-tight text-forest">Project Ihsan</span>
              <span lang="ar" className="font-arabic block text-sm font-medium text-gold-text">
                إحسان
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          {(isLiveRoute || isInfoRoute) && liveUser ? (
            <nav aria-label="Workspace navigation" className="ml-auto hidden items-center gap-1.5 lg:flex">
              {liveNav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={isActive(loc, n.href) ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
                    isActive(loc, n.href) ? "bg-forest text-ivory" : "text-ink hover:bg-sage hover:text-forest",
                  )}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          ) : isDemoRoute ? (
            <nav aria-label="Prototype views" className="ml-auto hidden items-center gap-1 lg:flex">
              {DEMO_NAV.slice(1).map((n, i) => (
                <span key={n.href} className="flex items-center">
                  {(i === 0 || i === 2 || i === 4) && (
                    <span className="mx-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {n.group || "Guide"}
                    </span>
                  )}
                  <Link
                    href={n.href}
                    data-testid={`link-nav-${n.short.toLowerCase()}`}
                    aria-current={isActive(loc, n.href) ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3 py-2 text-sm font-semibold transition-colors",
                      isActive(loc, n.href) ? "bg-forest text-ivory" : "text-ink hover:bg-sage hover:text-forest",
                    )}
                  >
                    {n.label}
                  </Link>
                </span>
              ))}
            </nav>
          ) : null}

          {/* Right Header Controls */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {isSignedIn ? (
              <>
                {liveUser && (
                  <span className="hidden rounded-full bg-sage px-3 py-1 text-xs font-semibold text-forest sm:inline-block">
                    {liveUser.displayName} · {liveUser.role === "qari" ? "Qari" : "Hafiz"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  data-testid="button-sign-out"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#D9D2BF] px-3.5 text-xs font-semibold text-forest transition-colors hover:bg-sage"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden />
                  Sign out
                </button>
              </>
            ) : (
              <>
                {isDemoRoute && <ResetDemo />}
                {!isAuthRoute && (
                  <Link
                    href="/sign-in"
                    data-testid="link-sign-in"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-ivory transition-opacity hover:opacity-95"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden />
                    Sign in
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="relative flex-1 pb-8 lg:pb-12">
        {children}
      </main>

      <footer className="border-t border-[#E3DFD3] px-4 pb-24 pt-6 text-center text-xs font-medium text-muted-foreground lg:pb-6">
        <BookOpen className="mx-auto mb-2 h-4 w-4 text-gold" aria-hidden />
        <p>A private, human-led circle. No scores, no rankings, no streaks.</p>
        <p className="mt-2">
          <Link
            href="/privacy"
            data-testid="link-footer-privacy"
            className="font-semibold text-forest underline-offset-4 hover:underline"
          >
            Privacy Notice
          </Link>
        </p>
      </footer>

      {/* Mobile Bottom Navigation */}
      {isLiveRoute && liveUser && liveNav.length > 0 && (
        <nav
          aria-label="Workspace navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E3DFD3] bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          <ul className="mx-auto grid max-w-md grid-cols-2">
            {liveNav.map((n) => {
              const active = isActive(loc, n.href);
              const Icon = n.icon;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className="flex min-h-[60px] flex-col items-center justify-center gap-1 px-2 text-xs font-semibold"
                  >
                    <span
                      className={cn(
                        "grid h-7 w-12 place-items-center rounded-full transition-colors",
                        active ? "bg-forest text-ivory" : "text-muted-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className={active ? "text-forest" : "text-muted-foreground"}>{n.short}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {isDemoRoute && (
        <nav
          aria-label="Prototype views"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E3DFD3] bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          <ul className="mx-auto grid max-w-lg grid-cols-6">
            {DEMO_NAV.map((n) => {
              const active = isActive(loc, n.href);
              const Icon = n.icon;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    data-testid={`link-mobile-${n.short.toLowerCase()}`}
                    aria-current={active ? "page" : undefined}
                    aria-label={n.group ? `${n.group}: ${n.label}` : n.label}
                    className="flex min-h-[60px] flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-semibold"
                  >
                    <span
                      className={cn(
                        "grid h-7 w-10 place-items-center rounded-full transition-colors",
                        active ? "bg-forest text-ivory" : "text-muted-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className={cn("max-w-full truncate", active ? "text-forest" : "text-muted-foreground")}>
                      {n.short}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
