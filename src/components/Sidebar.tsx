import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  BarChart3,
  BookOpen,
  ClipboardList,
  Mic,
  Layers,
  Settings,
  LogOut,
  Sparkles,
  Users,
  Building2,
  Linkedin,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { getFeatureFlags } from '../api/recruiter';

const COACH_NAV: Record<string, string> = {
  '/today': 'nav-today',
  '/coach': 'nav-coach',
  '/opportunities': 'nav-jobs',
  '/tracker': 'nav-tracker',
  '/networks': 'nav-network',
  '/settings': 'nav-settings',
  '/analytics': 'nav-analytics',
};

const primary = [
  { to: '/today', label: 'Today', icon: Sparkles },
  { to: '/coach', label: 'Coach', icon: MessageCircle },
  { to: '/digest', label: 'Digest', icon: LayoutDashboard },
  { to: '/opportunities', label: 'Jobs', icon: Briefcase },
  { to: '/tracker', label: 'Tracker', icon: ClipboardList },
  { to: '/prep', label: 'Prep', icon: Mic },
  { to: '/networks', label: 'Network', icon: Users },
];

const secondaryBase = [
  { to: '/resumes', label: 'Resumes', icon: FileText },
  { to: '/linkedin', label: 'LinkedIn', icon: Linkedin },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/stories', label: 'Stories', icon: BookOpen },
  { to: '/status', label: 'Pipeline', icon: Layers },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function NavItem({
  to,
  label,
  icon: Icon,
  isCollapsed,
}: {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isCollapsed?: boolean;
}) {
  return (
    <NavLink
      to={to}
      {...(COACH_NAV[to] ? { 'data-coach-id': COACH_NAV[to] } : {})}
      aria-label={isCollapsed ? label : undefined}
      className={({ isActive }) =>
        `group flex items-center min-h-10 ${isCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2 rounded-[12px] text-[14px] font-medium tracking-[-0.01em] transition-colors duration-200 ${
          isActive
            ? 'bg-accent-soft text-accent'
            : 'text-muted hover:text-ink hover:bg-soft'
        }`
      }
      title={isCollapsed ? label : undefined}
    >
      {({ isActive }) => (
        <>
          <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-accent' : 'text-muted group-hover:text-ink'}`} />
          {!isCollapsed && <span className="truncate">{label}</span>}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar({
  isCollapsed,
  onToggle,
  mobileOpen,
}: {
  isCollapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
}) {
  const { logout } = useAuth();
  const { profile } = useProfile();
  const desktop = useMediaQuery('(min-width: 768px)');
  const [recruiterMode, setRecruiterMode] = useState(false);
  const compact = isCollapsed && desktop;
  const nav = recruiterMode
    ? [...primary, { to: '/recruiter', label: 'Recruiter', icon: Building2 }]
    : primary;

  useEffect(() => {
    let cancelled = false;
    getFeatureFlags()
      .then((flags) => {
        if (!cancelled) setRecruiterMode(flags.recruiter_mode);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  const secondary = profile?.is_admin
    ? [...secondaryBase, { to: '/admin', label: 'Admin', icon: Settings }]
    : secondaryBase;

  return (
    <aside
      id="app-nav"
      inert={!desktop && !mobileOpen ? true : undefined}
      className={`fixed left-0 top-0 h-full w-[240px] md:w-[var(--nav-width)] bg-surface border-r border-line flex flex-col z-50 transition-transform duration-300 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      } md:translate-x-0`}
    >
      <div className={`h-[var(--topbar-height)] flex items-center ${compact ? 'justify-center px-0' : 'px-5'} border-b border-line`}>
        <NavLink to="/today" className="flex items-center gap-2.5 min-w-0" title={compact ? 'Copilot' : undefined} aria-label={compact ? 'Copilot home' : undefined}>
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-white">
            <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
          </span>
          {!compact && (
            <span className="text-[16px] font-semibold tracking-[-0.03em] text-ink truncate">
              Copilot
            </span>
          )}
        </NavLink>
      </div>

      <nav aria-label="Main" className={`flex-1 overflow-y-auto ${compact ? 'px-2' : 'px-3'} py-4 space-y-6`}>
        <div className="space-y-0.5">
          {nav.map((item) => (
            <NavItem key={item.to} {...item} isCollapsed={compact} />
          ))}
        </div>
        <div>
          {!compact && (
            <p className="px-3 mb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
              More
            </p>
          )}
          {compact && <div className="h-4" aria-hidden />}
          <div className="space-y-0.5">
            {secondary.map((item) => (
              <NavItem key={item.to} {...item} isCollapsed={compact} />
            ))}
          </div>
        </div>
      </nav>

      <div className={`px-2 pb-4 pt-2 border-t border-line flex ${compact ? 'flex-col items-center gap-2' : 'flex-row items-center gap-1'}`}>
        <button
          type="button"
          onClick={logout}
          className={`flex-1 flex items-center min-h-10 ${compact ? 'justify-center w-10 px-0' : 'gap-3 px-3 py-2'} rounded-[10px] text-[14px] font-medium text-muted hover:text-ink hover:bg-black/[0.04] transition-colors text-left cursor-pointer`}
          aria-label="Sign out"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!compact && <span>Sign out</span>}
        </button>
        <button
          type="button"
          onClick={onToggle}
          className={`hidden md:flex items-center justify-center ${compact ? 'w-10 h-10' : 'w-9 h-9'} rounded-[10px] text-muted hover:text-ink hover:bg-black/[0.04] transition-colors cursor-pointer shrink-0`}
          aria-pressed={isCollapsed}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-[18px] h-[18px]" /> : <ChevronLeft className="w-[18px] h-[18px]" />}
        </button>
      </div>
    </aside>
  );
}
