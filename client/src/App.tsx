import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Welcome from "@/pages/welcome";
import PublicLogin from "@/pages/public-login";
import OfficialLogin from "@/pages/official-login";
import PublicDashboard from "@/pages/public-dashboard";
import OfficialDashboard from "@/pages/official-dashboard";
import EmergencyReport from "@/pages/emergency-report";
import LiveMap from "@/pages/live-map";
import OfflineIndicator from "@/components/offline-indicator";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Welcome} />
      <Route path="/public-login" component={PublicLogin} />
      <Route path="/official-login" component={OfficialLogin} />
      <Route path="/public-dashboard" component={PublicDashboard} />
      <Route path="/official-dashboard" component={OfficialDashboard} />
      <Route path="/emergency-report" component={EmergencyReport} />
      <Route path="/live-map" component={LiveMap} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <OfflineIndicator />
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
