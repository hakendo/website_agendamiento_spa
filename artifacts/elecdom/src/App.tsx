import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

// Pages
import Home from "@/pages/public/Home";
import AdminLogin from "@/pages/admin/Login";
import Dashboard from "@/pages/admin/Dashboard";
import Appointments from "@/pages/admin/Appointments";
import Visits from "@/pages/admin/Visits";
import Settings from "@/pages/admin/Settings";
import Posts from "@/pages/admin/Posts";
import Availability from "@/pages/admin/Availability";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      {/* Public SPA */}
      <Route path="/" component={Home} />
      
      {/* Admin Panel */}
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin" component={Dashboard} />
      <Route path="/admin/appointments" component={Appointments} />
      <Route path="/admin/visits" component={Visits} />
      <Route path="/admin/posts" component={Posts} />
      <Route path="/admin/settings" component={Settings} />
      <Route path="/admin/availability" component={Availability} />
      
      {/* Missing explicit routes stubbed as Dashboard for completeness to not break navigation */}
      <Route path="/admin/clients" component={Dashboard} /> 
      <Route path="/admin/contacts" component={Dashboard} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
