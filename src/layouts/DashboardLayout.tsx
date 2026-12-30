import { Sidebar } from "../components/Sidebar";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, LogOut, Quote, Sparkles, Search } from "lucide-react";
import { useCallback, useState, useEffect } from "react";
import { clsx } from "clsx";
import { supabase } from "../lib/supabase";
import { useAccess } from "../lib/access";
import { randomWisdom } from "../lib/wisdom";
import { useLoad } from "../hooks/useLoad";
import { SeasonSwitcher } from "../components/SeasonSwitcher";
import { ReadOnlyNote } from "../components/ui/States";
import { Modal } from "../components/ui/Modal";
import { CommandPalette } from "../components/CommandPalette";
import { BottomNav } from "../components/BottomNav";

export const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = location.pathname.split("/")[1] || "Overview";
  const isHome =
    pageTitle.toLowerCase() === "home" ||
    pageTitle.toLowerCase() === "overview";

  const { userId, email, season, signOut } = useAccess();
  const loadName = useCallback(async () => {
    const { data } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", userId)
      .single();
    return data?.full_name as string | undefined;
  }, [userId]);
  const { data: fullName } = useLoad(loadName);
  const userName = fullName || email.split("@")[0];
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(() => {
    // Only on the first entry of the browser session
    return !sessionStorage.getItem("fler_wisdom_shown");
  });
  const [notificationMessage, setNotificationMessage] = useState(randomWisdom);


  useEffect(() => {
    sessionStorage.setItem("fler_wisdom_shown", "true");

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }

      // Alt + number shortcuts
      if (e.altKey && ["1", "2", "3", "4", "5"].includes(e.key)) {
        e.preventDefault();
        const routes = ["/home", "/database", "/events", "/teams", "/profile"];
        const index = parseInt(e.key) - 1;
        if (routes[index]) {
          navigate(routes[index]);
        }
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [navigate]);

  const handleBellClick = () => {
    setNotificationMessage(randomWisdom());
    setIsNotificationOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-background font-sans">
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
      />
      <main
        className={clsx(
          "flex-1 min-w-0 flex flex-col min-h-screen relative transition-all duration-300",
          sidebarCollapsed ? "md:ml-16" : "md:ml-72",
        )}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md px-3 md:px-8 py-3 md:py-5 flex items-center justify-between gap-2 border-b border-gray-200/50">
          <div className="flex items-center gap-2 md:gap-4 min-w-0">
            {/* Animated Hamburger / X toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden shrink-0 w-11 h-11 flex flex-col items-center justify-center gap-[5px] p-1 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors relative"
              aria-label="Toggle menu"
              aria-expanded={sidebarOpen}
            >
              <span
                className={clsx(
                  "block h-0.5 bg-gray-700 rounded-full transition-all duration-300 origin-center",
                  sidebarOpen ? "w-5 rotate-45 translate-y-[7px]" : "w-6",
                )}
              />
              <span
                className={clsx(
                  "block h-0.5 bg-gray-700 rounded-full transition-all duration-300",
                  sidebarOpen ? "w-0 opacity-0" : "w-5 opacity-100",
                )}
              />
              <span
                className={clsx(
                  "block h-0.5 bg-gray-700 rounded-full transition-all duration-300 origin-center",
                  sidebarOpen ? "w-5 -rotate-45 -translate-y-[7px]" : "w-6",
                )}
              />
            </button>
            <p className="text-base md:text-xl font-bold text-text capitalize tracking-tight line-clamp-2 min-w-0">
              {isHome ? (
                <span className="bg-gradient-to-r from-text to-gray-500 bg-clip-text text-transparent">
                  Welcome back, {userName.split(" ")[0]}
                </span>
              ) : (
                pageTitle.replace("-", " ")
              )}
            </p>
          </div>

          <div className="flex items-center gap-1.5 md:gap-4 shrink-0">
            <SeasonSwitcher />
            {/* Command Palette trigger */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              aria-label="Search"
              className="flex items-center justify-center gap-2 h-10 min-w-10 px-3 bg-white hover:bg-gray-50 border border-gray-200/60 rounded-full shadow-sm text-gray-400 hover:text-gray-600 transition-all text-xs md:text-sm font-medium"
              title="Search (Ctrl+K)"
            >
              <Search size={16} />
              <span className="hidden lg:inline">Search...</span>
              <kbd className="hidden lg:inline-flex items-center gap-0.5 bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded text-[11px] font-mono text-gray-500">
                Ctrl K
              </kbd>
            </button>

            <button
              onClick={handleBellClick}
              className="relative p-2.5 bg-white rounded-full shadow-sm hover:shadow-md text-gray-500 hover:text-primary transition-all"
              aria-label="View daily wisdom"
            >
              <Bell size={20} />
              <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
            </button>

            <button
              onClick={signOut}
              className="hidden md:flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-white rounded-full shadow-sm hover:shadow-md text-gray-500 hover:text-red-500 transition-all text-sm md:text-base"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={18} />
              <span className="font-medium hidden lg:inline">Logout</span>
            </button>
          </div>
        </header>

        {season.status === "read_only" && <ReadOnlyNote name={season.name} />}

        <div className="flex-1 p-2 sm:p-4 md:p-8 animate-fade-in pb-24 md:pb-8">
          <Outlet key={season.id} />
        </div>
      </main>

      <BottomNav />

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />

      <Modal
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        title="Daily Wisdom"
        size="md"
      >
        <div className="flex flex-col items-center justify-center py-8 px-6">
          {/* Decorative Icon */}
          <div className="mb-8 relative">
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl opacity-60"></div>
            <div className="bg-primary/10 p-4 rounded-full relative z-10">
              <Sparkles className="w-10 h-10 text-primary animate-pulse" />
            </div>
          </div>

          {/* Message with Decorative Quotes */}
          <div className="relative max-w-sm text-center mb-10">
            <Quote className="absolute -top-6 -left-2 w-8 h-8 text-primary/10 transform -scale-x-100" />

            <p className="text-xl md:text-2xl font-serif font-medium text-gray-800 leading-relaxed tracking-wide italic">
              {notificationMessage}
            </p>

            <Quote className="absolute -bottom-6 -right-2 w-8 h-8 text-primary/10" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
