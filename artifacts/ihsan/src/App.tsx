import { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import { IhsanProvider } from "@/state/ihsan-store";
import { AppShell } from "@/components/AppShell";
import Welcome from "@/pages/welcome";
import HafizDashboard from "@/pages/hafiz";
import Roadmap from "@/pages/roadmap";
import QariDashboard from "@/pages/qari";
import Assess from "@/pages/assess";
import DesignSystem from "@/pages/design-system";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Welcome} />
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

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <IhsanProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </IhsanProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
