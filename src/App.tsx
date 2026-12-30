import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAccess } from "./lib/access";
import { AccessProvider } from "./components/AccessProvider";
import { DashboardLayout } from "./layouts/DashboardLayout";

const Home = lazy(() => import("./pages/Home").then((m) => ({ default: m.Home })));
const Events = lazy(() => import("./pages/Events").then((m) => ({ default: m.Events })));
const EventDossier = lazy(() =>
  import("./pages/EventDossier").then((m) => ({ default: m.EventDossier })),
);
const Teams = lazy(() => import("./pages/Teams").then((m) => ({ default: m.Teams })));
const TeamReport = lazy(() =>
  import("./pages/TeamReport").then((m) => ({ default: m.TeamReport })),
);
const Database = lazy(() =>
  import("./pages/Database").then((m) => ({ default: m.Database })),
);
const AddContact = lazy(() =>
  import("./pages/AddContact").then((m) => ({ default: m.AddContact })),
);
const Profile = lazy(() => import("./pages/Profile").then((m) => ({ default: m.Profile })));
const LogisticsDashboard = lazy(() =>
  import("./pages/logistics/LogisticsDashboard").then((m) => ({
    default: m.LogisticsDashboard,
  })),
);
const SponsoringEvents = lazy(() =>
  import("./pages/sponsoring/SponsoringEvents").then((m) => ({
    default: m.SponsoringEvents,
  })),
);
const SponsoringDashboard = lazy(() =>
  import("./pages/sponsoring/SponsoringDashboard").then((m) => ({
    default: m.SponsoringDashboard,
  })),
);
const SuperAdmin = lazy(() =>
  import("./pages/SuperAdmin").then((m) => ({ default: m.SuperAdmin })),
);
const AccessPage = lazy(() =>
  import("./pages/AccessPage").then((m) => ({ default: m.AccessPage })),
);
const Secretary = lazy(() =>
  import("./pages/Secretary").then((m) => ({ default: m.Secretary })),
);

const AppRoutes = () => {
  // Hiding a page is a convenience. The database decides what anyone can read.
  const { isAdmin, isSecretary } = useAccess();
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/home" element={<Home />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:id/dossier" element={<EventDossier />} />
        <Route path="/teams" element={<Teams />} />
        <Route path="/teams/:id/report" element={<TeamReport />} />
        <Route path="/teams/logistics" element={<LogisticsDashboard />} />
        <Route path="/teams/logistics/add" element={<AddContact kind="logistics" />} />
        <Route path="/teams/sponsoring" element={<SponsoringEvents />} />
        <Route path="/teams/sponsoring/:eventId" element={<SponsoringDashboard />} />
        <Route path="/teams/sponsoring/:eventId/add" element={<AddContact kind="companies" />} />
        <Route path="/database" element={<Database />} />
        <Route path="/database/add" element={<AddContact />} />
        <Route path="/profile" element={<Profile />} />
        {isSecretary && <Route path="/secretary" element={<Secretary />} />}
        {isAdmin && <Route path="/super-admin" element={<SuperAdmin />} />}
        {isAdmin && <Route path="/access" element={<AccessPage />} />}
      </Route>
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
};

const App = () => (
  <AccessProvider>
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="h-screen w-full flex items-center justify-center">
            <Loader2 className="animate-spin text-primary" size={40} aria-label="Loading" />
          </div>
        }
      >
        <AppRoutes />
      </Suspense>
    </BrowserRouter>
  </AccessProvider>
);

export default App;
