import { Menu, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

interface HeaderProps {
  menuOpen: boolean;
  onMenu: () => void;
  onFollowUp?: (applicationId: string) => void;
}

export default function Header({ menuOpen, onMenu, onFollowUp }: HeaderProps) {
  const { userName } = useAuth();
  const first = userName?.split(' ')[0] ?? 'Account';

  return (
    <header className="fixed top-0 left-0 md:left-[var(--nav-width)] w-full md:w-[calc(100%-var(--nav-width))] h-[var(--topbar-height)] bg-surface/85 backdrop-blur-[20px] border-b border-line flex items-center justify-between px-4 sm:px-6 lg:px-8 z-40 transition-[left,width] duration-300">
      <button
        type="button"
        className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-[12px] text-ink hover:bg-accent-soft"
        aria-expanded={menuOpen}
        aria-controls="app-nav"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        onClick={onMenu}
      >
        {menuOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
      </button>
      <div className="flex items-center gap-3 ml-auto">
        <NotificationBell onFollowUp={onFollowUp} />
        <div className="flex items-center gap-2.5 pl-3 border-l border-line">
          <span className="text-[13px] font-medium text-ink hidden sm:inline">{first}</span>
          <div className="w-8 h-8 rounded-full bg-accent-soft border border-line flex items-center justify-center" aria-hidden>
            <User className="w-3.5 h-3.5 text-accent" strokeWidth={1.75} />
          </div>
        </div>
      </div>
    </header>
  );
}
