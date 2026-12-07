import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import FollowUpDrawer from '../components/FollowUpDrawer';
import { useMediaQuery } from '../hooks/useMediaQuery';

export default function AppLayout() {
  const { pathname } = useLocation();
  const desktop = useMediaQuery('(min-width: 768px)');
  const [followUpAppId, setFollowUpAppId] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);

  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebarCollapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sidebarCollapsed', String(isCollapsed));
    } catch {
      // Ignore
    }
  }, [isCollapsed]);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (desktop) setNavOpen(false);
  }, [desktop]);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNavOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [navOpen]);

  return (
    <div
      className="flex min-h-screen text-ink bg-canvas"
      style={{ '--nav-width': isCollapsed ? '72px' : '240px' } as React.CSSProperties}
    >
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      {navOpen && (
        <button
          type="button"
          className="fixed inset-x-0 bottom-0 top-[var(--topbar-height)] z-30 bg-ink/40 md:hidden"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      )}
      <Sidebar
        isCollapsed={isCollapsed}
        onToggle={() => setIsCollapsed((value) => !value)}
        mobileOpen={navOpen}
      />
      <div className="flex-1 min-h-screen ml-0 md:ml-[var(--nav-width)] pt-[var(--topbar-height)] flex flex-col transition-[margin] duration-300">
        <Header
          menuOpen={navOpen}
          onMenu={() => setNavOpen((open) => !open)}
          onFollowUp={(id) => setFollowUpAppId(id)}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8 w-full max-w-[1280px] mx-auto outline-none"
        >
          <Outlet />
        </main>
      </div>
      <FollowUpDrawer applicationId={followUpAppId} onClose={() => setFollowUpAppId(null)} />
    </div>
  );
}
