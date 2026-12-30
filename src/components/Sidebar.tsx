import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  Database,
  User,
  ShieldCheck,
  ClipboardList,
  ChevronLeft,
  Truck,
  Users,
  KeyRound,
  LogOut,
} from "lucide-react";
import { clsx } from "clsx";
import { useRef, useState } from "react";
import { useAccess } from "../lib/access";

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  end?: boolean;
  shortcut?: string;
}

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

/* ── Tooltip wrapper — uses fixed positioning to escape scrollable nav ── */
const NavTooltip = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => {
  const [visible, setVisible] = useState(false);
  const [y, setY] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const show = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setY(rect.top + rect.height / 2);
    }
    setVisible(true);
  };

  return (
    <div
      ref={ref}
      className="relative flex justify-center w-full"
      onMouseEnter={show}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div
          style={{
            position: "fixed",
            left: "4.5rem",
            top: y,
            transform: "translateY(-50%)",
          }}
          className="z-[9999] px-3 py-1.5 bg-gray-900 text-white text-xs font-bold rounded-lg whitespace-nowrap shadow-xl pointer-events-none animate-fade-in"
        >
          {label}
          <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900" />
        </div>
      )}
    </div>
  );
};

/* ── Single nav link that adapts to collapsed / full mode ── */
const SideNavLink = ({
  icon: Icon,
  label,
  path,
  collapsed,
  onClose,
  shortcut,
  end,
}: {
  icon: React.ElementType;
  label: string;
  path: string;
  collapsed: boolean;
  onClose: () => void;
  shortcut?: string;
  end?: boolean;
}) => (
  <NavLink to={path} end={end} onClick={onClose} aria-label={label} className="block w-full">
    {({ isActive }) =>
      collapsed ? (
        <div
          className={clsx(
            "w-10 h-10 flex items-center justify-center rounded-2xl mx-auto transition-all duration-200",
            isActive
              ? "bg-primary text-white shadow-lg shadow-primary/30 scale-110"
              : "bg-white/5 text-gray-400 hover:bg-primary/20 hover:text-white hover:scale-105",
          )}
        >
          <Icon size={20} />
        </div>
      ) : (
        <div
          className={clsx(
            "flex items-center justify-between w-full px-4 py-3.5 rounded-xl transition-all duration-200 group/link",
            isActive
              ? "bg-primary text-white shadow-lg shadow-primary/25 font-semibold"
              : "text-gray-400 hover:bg-white/5 hover:text-white",
          )}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Icon
              size={22}
              className={clsx(
                "transition-transform duration-200",
                isActive ? "scale-110" : "group-hover/link:scale-110",
              )}
            />
            <span className="text-sm whitespace-nowrap truncate">{label}</span>
          </div>
          {shortcut && (
            <kbd
              className={clsx(
                "hidden group-hover/link:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-mono border transition-all shrink-0",
                isActive
                  ? "bg-white/20 border-white/20 text-white"
                  : "bg-white/5 border-white/5 text-gray-500",
              )}
            >
              {shortcut}
            </kbd>
          )}
        </div>
      )
    }
  </NavLink>
);

export const Sidebar = ({
  sidebarOpen,
  setSidebarOpen,
  sidebarCollapsed,
  setSidebarCollapsed,
}: SidebarProps) => {
  const { isAdmin, isSecretary, signOut } = useAccess();

  const navItems: NavItem[] = [
    { icon: LayoutDashboard, label: "Overview", path: "/home", shortcut: "Alt+1" },
    { icon: Database, label: "Database", path: "/database", shortcut: "Alt+2" },
    { icon: Calendar, label: "Events", path: "/events", shortcut: "Alt+3" },
    {
      icon: Truck,
      label: "Logistics",
      path: "/teams/logistics",
    },
    { icon: Users, label: "Teams", path: "/teams", end: true, shortcut: "Alt+4" },
    { icon: User, label: "My Profile", path: "/profile", shortcut: "Alt+5" },
  ];

  const secretaryItems: NavItem[] = [
    {
      icon: ClipboardList,
      label: "Secretary",
      path: "/secretary",
    },
  ];
  const adminItems: NavItem[] = [
    { icon: KeyRound, label: "Access & Seasons", path: "/access" },
    {
      icon: ShieldCheck,
      label: "Super Admin",
      path: "/super-admin",
    },
  ];

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const collapsed = sidebarCollapsed && !isMobile;

  const closeMobile = () => setSidebarOpen(false);

  const renderItems = (items: NavItem[]) =>
    items.map((item) => {
      // Desktop: collapse logic
      return collapsed ? (
        <NavTooltip key={item.path} label={item.label}>
          <SideNavLink
            icon={item.icon}
            label={item.label}
            path={item.path}
            collapsed={true}
            onClose={closeMobile}
            shortcut={item.shortcut}
            end={item.end}
          />
        </NavTooltip>
      ) : (
        <SideNavLink
          key={item.path}
          icon={item.icon}
          label={item.label}
          path={item.path}
          collapsed={false}
          onClose={closeMobile}
          shortcut={item.shortcut}
            end={item.end}
        />
      );
    });

  return (
    <>
      {/* ── Mobile overlay ── */}
      <div
        onClick={closeMobile}
        className={clsx(
          "fixed inset-0 z-40 md:hidden transition-all duration-500",
          sidebarOpen
            ? "bg-black/40 backdrop-blur-sm pointer-events-auto"
            : "bg-transparent backdrop-blur-none pointer-events-none",
        )}
      />

      {/* ── Sidebar panel ── */}
      <aside
        className={clsx(
          "h-screen bg-sidebar text-white flex flex-col fixed left-0 top-0 shadow-2xl z-50",
          "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
          /* desktop width */
          sidebarCollapsed ? "md:w-16" : "md:w-72",
          /* mobile: always w-72, slides in/out */
          "w-72",
          sidebarOpen ? "translate-x-0" : "-translate-x-full invisible md:visible md:translate-x-0",
        )}
      >
        {/* Header */}
        <div
          className={clsx(
            "flex items-center border-b border-white/5 shrink-0 transition-all duration-300",
            collapsed
              ? "justify-center px-2 py-5"
              : "justify-between px-6 py-5 md:px-8",
          )}
        >
          {!collapsed && (
            <h1 className="text-xl md:text-2xl font-bold tracking-tighter bg-gradient-to-br from-primary to-secondary bg-clip-text text-transparent whitespace-nowrap overflow-hidden">
              FLER DataBase
            </h1>
          )}

          {/* Desktop collapse chevron */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={clsx(
              "hidden md:flex items-center justify-center rounded-xl transition-all duration-200",
              "hover:bg-white/10 text-gray-400 hover:text-white shrink-0",
              collapsed ? "w-10 h-10" : "w-8 h-8",
            )}
            aria-label={
              collapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronLeft
              size={18}
              className={clsx(
                "transition-transform duration-300",
                collapsed && "rotate-180",
              )}
            />
          </button>

          {/* Mobile X close */}
          <button
            onClick={closeMobile}
            className="md:hidden w-11 h-11 flex items-center justify-center rounded-xl hover:bg-white/10 transition-colors relative shrink-0"
            aria-label="Close sidebar"
          >
            <span className="absolute block w-5 h-0.5 bg-white rounded-full rotate-45" />
            <span className="absolute block w-5 h-0.5 bg-white rounded-full -rotate-45" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          className={clsx(
            "flex-1 py-4 overflow-y-auto",
            collapsed
              ? "flex flex-col items-center gap-1 px-3"
              : "px-4 space-y-1",
          )}
        >
          {/* Main label */}
          {!collapsed ? (
            <p className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Menu
            </p>
          ) : (
            <div className="w-6 h-px bg-white/10 mb-2" />
          )}

          {renderItems(navItems)}

          {isSecretary && (
            <>
              {collapsed ? (
                <div className="w-6 h-px bg-white/10 my-2" />
              ) : (
                <p className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 mt-6">
                  Secretary
                </p>
              )}
              {renderItems(secretaryItems)}
            </>
          )}

          {isAdmin && (
            <>
              {collapsed ? (
                <div className="w-6 h-px bg-white/10 my-2" />
              ) : (
                <p className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 mt-6">
                  Admin
                </p>
              )}
              {renderItems(adminItems)}
            </>
          )}
        </nav>

        {/* The header has no room for this on phones */}
        <button
          onClick={signOut}
          className="md:hidden m-4 px-4 py-3.5 flex items-center gap-3.5 rounded-xl bg-white/5 text-gray-300 hover:text-white text-sm font-semibold"
        >
          <LogOut size={22} /> Logout
        </button>
      </aside>
    </>
  );
};
