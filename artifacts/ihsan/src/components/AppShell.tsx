import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, Compass, Home, Map, Palette, PenLine, RotateCcw, Users } from "lucide-react";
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
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Welcome", short: "Home", icon: Home, group: "" },
  { href: "/hafiz", label: "Strength Map", short: "Map", icon: Map, group: "Hafiz" },
  { href: "/hafiz/roadmap", label: "Roadmap", short: "Roadmap", icon: Compass, group: "Hafiz" },
  { href: "/qari", label: "Circle", short: "Circle", icon: Users, group: "Qari" },
  { href: "/qari/assess", label: "Assess", short: "Assess", icon: PenLine, group: "Qari" },
  { href: "/design-system", label: "Design System", short: "System", icon: Palette, group: "" },
];

function isActive(loc: string, href: string) {
  if (href === "/") return loc === "/";
  if (href === "/hafiz") return loc === "/hafiz";
  if (href === "/qari") return loc === "/qari";
  return loc.startsWith(href);
}

function ResetDemo({ compact }: { compact?: boolean }) {
  const { reset } = useIhsan();
  const { toast } = useToast();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          data-testid="button-reset-demo"
          aria-label="Reset demo data"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D9D2BF] px-3 text-xs font-semibold text-forest transition-colors hover:bg-sage"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          {!compact && "Reset Demo"}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-3xl bg-card">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-forest">Return to the original sample?</AlertDialogTitle>
          <AlertDialogDescription>
            Assessments, prepared portions and reflections made in this prototype will be replaced with the fictional
            starting data.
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
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ivory"
      >
        Skip to main content
      </a>
      <DemoBanner />
      <header className="sticky top-0 z-40 border-b border-[#E3DFD3] bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" data-testid="link-logo" aria-label="Project Ihsan home">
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
          <nav aria-label="Prototype views" className="ml-auto hidden items-center gap-1 lg:flex">
            {NAV.slice(1).map((n, i) => (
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
          <div className="ml-auto shrink-0 lg:ml-3">
            <ResetDemo compact={false} />
          </div>
        </div>
      </header>

      <main id="main-content" className="relative flex-1 pb-28 lg:pb-16">{children}</main>

      <footer className="hidden border-t border-[#E3DFD3] py-6 text-center text-xs font-medium text-muted-foreground lg:block">
        <BookOpen className="mx-auto mb-2 h-4 w-4 text-gold" aria-hidden />
        A private, human-led circle. No scores, no rankings, no streaks.
      </footer>

      <nav
        aria-label="Prototype views"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E3DFD3] bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-6">
          {NAV.map((n) => {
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
                  <span className={cn("truncate max-w-full", active ? "text-forest" : "text-muted-foreground")}>{n.short}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
