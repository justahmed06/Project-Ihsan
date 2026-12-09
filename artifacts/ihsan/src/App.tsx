import { useEffect, useRef, type ReactNode } from "react";
import { ClerkProvider, SignIn, SignUp, useClerk, useAuth } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { Ornament } from "@/design-system/SectionHeader";
import { IhsanProvider } from "@/state/ihsan-store";
import { AppShell } from "@/components/AppShell";
import { ihsanApi, type UserRole } from "@/lib/api";

import Welcome from "@/pages/welcome";
import HafizDashboard from "@/pages/hafiz";
import Roadmap from "@/pages/roadmap";
import QariDashboard from "@/pages/qari";
import Assess from "@/pages/assess";
import DesignSystem from "@/pages/design-system";
import NotFound from "@/pages/not-found";

import OnboardingPage from "@/pages/onboarding";
import LiveHafizDashboard from "@/pages/live-hafiz";
import LiveRoadmapPage from "@/pages/live-roadmap";
import LiveQariDashboard from "@/pages/live-qari";
import LiveAssessPage from "@/pages/live-assess";
import PrivacyPage from "@/pages/privacy";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

// REQUIRED — canonical Replit-managed Clerk wiring
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#183E35",
    colorForeground: "#1F2824",
    colorMutedForeground: "#55615C",
    colorDanger: "#8C4234",
    colorBackground: "#FBFAF6",
    colorInput: "#F7F5EF",
    colorInputForeground: "#1F2824",
    colorNeutral: "#1F2824",
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    borderRadius: "0.875rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#FBFAF6] border border-[#E3DFD3] rounded-3xl w-[440px] max-w-full overflow-hidden shadow-sm",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-[#183E35] font-semibold",
    headerSubtitle: "text-[#55615C]",
    socialButtonsBlockButton: "border border-[#D9D2BF] bg-[#F7F5EF] hover:bg-[#E7EFEA]",
    socialButtonsBlockButtonText: "text-[#1F2824] font-semibold",
    formFieldLabel: "text-[#1F2824] font-medium",
    formFieldInput: "border border-[#D9D2BF] bg-[#F7F5EF] text-[#1F2824]",
    formButtonPrimary: "bg-[#183E35] text-[#F7F5EF] hover:bg-[#183E35]/90 rounded-full font-semibold",
    footerActionText: "text-[#55615C]",
    footerActionLink: "text-[#183E35] font-semibold hover:underline",
    dividerText: "text-[#55615C]",
    dividerLine: "bg-[#E3DFD3]",
    identityPreviewEditButton: "text-[#183E35]",
    formFieldSuccessText: "text-[#183E35]",
    alert: "border border-[#8C4234]/30 bg-[#F6ECEA]",
    alertText: "text-[#8C4234]",
    logoBox: "justify-center",
    logoImage: "h-10 w-10 rounded-xl",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[calc(100dvh-10rem)] items-center justify-center px-4 py-10">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[calc(100dvh-10rem)] items-center justify-center px-4 py-10">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

/**
 * Clears all sensitive TanStack Query cache whenever the signed-in user changes or signs out.
 */
function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function BrandedLoadingState({ label = "Opening your sanctuary…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[calc(100dvh-10rem)] flex-col items-center justify-center gap-3 px-4 text-center"
    >
      <span className="grid h-12 w-12 animate-pulse place-items-center rounded-2xl bg-forest shadow-sm">
        <Ornament size={22} />
      </span>
      <p className="text-sm font-medium text-forest">{label}</p>
    </div>
  );
}

function HomeRoute() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <BrandedLoadingState label="Preparing Project Ihsan…" />;
  }

  return isSignedIn ? <Redirect to="/portal" /> : <Welcome />;
}

function PortalRedirect() {
  const { isLoaded, isSignedIn } = useAuth();
  const meQuery = useQuery({
    queryKey: ["ihsan-me"],
    queryFn: ihsanApi.getMe,
    enabled: Boolean(isLoaded && isSignedIn),
  });

  if (!isLoaded || (isSignedIn && meQuery.isLoading)) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-12">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-32 w-full rounded-3xl" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <Redirect to="/" />;
  }

  const user = meQuery.data?.user;
  if (!user) {
    return <Redirect to="/onboarding" />;
  }

  return <Redirect to={user.role === "qari" ? "/app/qari" : "/app/hafiz"} />;
}

function ProtectedRoleRoute({
  requiredRole,
  children,
}: {
  requiredRole: UserRole;
  children: ReactNode;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const meQuery = useQuery({
    queryKey: ["ihsan-me"],
    queryFn: ihsanApi.getMe,
    enabled: Boolean(isLoaded && isSignedIn),
  });

  if (!isLoaded || (isSignedIn && meQuery.isLoading)) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-12">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full rounded-3xl" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <Redirect to="/" />;
  }

  const user = meQuery.data?.user;
  if (!user) {
    return <Redirect to="/onboarding" />;
  }

  if (user.role !== requiredRole) {
    return <Redirect to={user.role === "qari" ? "/app/qari" : "/app/hafiz"} />;
  }

  return <>{children}</>;
}

function OnboardingGate() {
  const { isLoaded, isSignedIn } = useAuth();
  const meQuery = useQuery({
    queryKey: ["ihsan-me"],
    queryFn: ihsanApi.getMe,
    enabled: Boolean(isLoaded && isSignedIn),
  });

  if (!isLoaded || (isSignedIn && meQuery.isLoading)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Skeleton className="h-72 w-full rounded-3xl" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <Redirect to="/" />;
  }

  if (meQuery.data?.user) {
    return <Redirect to={meQuery.data.user.role === "qari" ? "/app/qari" : "/app/hafiz"} />;
  }

  return <OnboardingPage />;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function AppRoutes() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={HomeRoute} />
          <Route path="/portal" component={PortalRedirect} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          <Route path="/privacy" component={PrivacyPage} />
          <Route path="/onboarding" component={OnboardingGate} />

          {/* Authenticated Role-Specific Live App Routes */}
          <Route path="/app/hafiz">
            <ProtectedRoleRoute requiredRole="hafiz">
              <LiveHafizDashboard />
            </ProtectedRoleRoute>
          </Route>
          <Route path="/app/roadmap">
            <ProtectedRoleRoute requiredRole="hafiz">
              <LiveRoadmapPage />
            </ProtectedRoleRoute>
          </Route>
          <Route path="/app/qari">
            <ProtectedRoleRoute requiredRole="qari">
              <LiveQariDashboard />
            </ProtectedRoleRoute>
          </Route>
          <Route path="/app/assess">
            <ProtectedRoleRoute requiredRole="qari">
              <LiveAssessPage />
            </ProtectedRoleRoute>
          </Route>
          <Route path="/app/assess/:studentId">
            <ProtectedRoleRoute requiredRole="qari">
              <LiveAssessPage />
            </ProtectedRoleRoute>
          </Route>

          {/* Completely Isolated Fictional Demo Prototype Routes (client-only localStorage) */}
          <Route path="/demo" component={Welcome} />
          <Route path="/hafiz" component={HafizDashboard} />
          <Route path="/hafiz/roadmap" component={Roadmap} />
          <Route path="/qari" component={QariDashboard} />
          <Route path="/qari/assess" component={Assess} />
          <Route path="/qari/assess/:studentId" component={Assess} />
          <Route path="/design-system" component={DesignSystem} />

          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </AppShell>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Sign in to Project Ihsan",
            subtitle: "Enter your private Hifz revision space",
          },
        },
        signUp: {
          start: {
            title: "Create your Project Ihsan account",
            subtitle: "Choose your Hafiz or Qari role on the next step",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <IhsanProvider>
            <AppRoutes />
            <Toaster />
          </IhsanProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
