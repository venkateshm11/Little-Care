import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookHeart,
  CalendarClock,
  Heart,
  Home,
  MessageCircleHeart,
  Settings,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { CharacterSlot } from '../common/CharacterSlot';

const BUBU_NAV = [
  { to: '/bubu', label: 'Home', Icon: Home, end: true },
  { to: '/bubu/diary', label: 'Diary', Icon: BookHeart },
  { to: '/bubu/progress', label: 'Progress', Icon: BarChart3 },
  { to: '/bubu/settings', label: 'Settings', Icon: Settings },
];

const DUDU_NAV = [
  { to: '/dudu', label: 'Home', Icon: Home, end: true },
  { to: '/dudu/activity', label: 'Activity', Icon: Activity },
  { to: '/dudu/history', label: 'History', Icon: CalendarClock },
  { to: '/dudu/settings', label: 'Settings', Icon: Settings },
];

export function AppShell() {
  const { role, profile } = useAuth();
  const {
    isOnline,
    pendingSyncCount,
    failedSyncCount,
    isFlushing,
    flushQueueNow,
    unreadMessageCount,
    preferences,
  } = useData();

  const isDudu = role === 'dudu';
  const navItems = isDudu ? DUDU_NAV : BUBU_NAV;
  const messagesPath = isDudu ? '/dudu/messages' : '/bubu/messages';

  return (
    <div className="min-h-dvh bg-care-bg text-care-text flex flex-col lg:flex-row">
      {/* Desktop Sidebar (balanced experience on wide screens) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white/85 backdrop-blur border-r border-care-primary/20 p-5 sticky top-0 h-dvh">
        <div className="flex items-center gap-3 mb-7">
          <CharacterSlot
            pose={isDudu ? 'dudu-idle' : 'bubu-idle'}
            size={44}
            showLabel={false}
          />
          <div>
            <h1 className="font-display font-bold text-lg leading-tight text-care-text flex items-center gap-1">
              Little Care
              <Heart size={14} className="text-care-button fill-care-button" />
            </h1>
            <p className="text-[11px] font-semibold text-care-muted">
              {profile?.displayName || (isDudu ? 'Dudu' : 'Bubu')} · {isDudu ? 'Viewer' : 'Owner'}
            </p>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5 flex-1" aria-label="Main navigation">
          {navItems.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                  isActive
                    ? isDudu
                      ? 'bg-[#F3EAE4] text-[#7D5842]'
                      : 'bg-care-soft text-care-text shadow-sm'
                    : 'text-care-muted hover:bg-care-bg hover:text-care-text'
                }`
              }
            >
              <Icon size={19} strokeWidth={2.2} />
              <span>{label}</span>
            </NavLink>
          ))}

          <NavLink
            to={messagesPath}
            className={({ isActive }) =>
              `flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all mt-2 ${
                isActive
                  ? 'bg-care-soft text-care-text shadow-sm'
                  : 'text-care-muted hover:bg-care-bg hover:text-care-text'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <MessageCircleHeart size={19} strokeWidth={2.2} />
              Messages
            </span>
            {unreadMessageCount > 0 && (
              <span className="bg-care-button text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {unreadMessageCount}
              </span>
            )}
          </NavLink>
        </nav>

        <div className="mt-auto rounded-2xl bg-care-bg p-3.5 text-center border border-care-primary/15">
          <p className="text-[11px] font-bold text-care-text">Bubu takes care.</p>
          <p className="text-[11px] text-care-muted">Dudu sends love. ❤️</p>
          {preferences.showPlaceholderLabels && (
            <p className="mt-1.5 text-[9px] uppercase tracking-wide text-care-muted/70">
              Placeholder art mode
            </p>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Offline / Sync Status Banner */}
        {(!isOnline || pendingSyncCount > 0 || failedSyncCount > 0) && (
          <div className="sticky top-0 z-30 px-4 pt-2 bg-care-bg/90 backdrop-blur">
            <div
              className={`max-w-2xl mx-auto rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold border ${
                !isOnline
                  ? 'bg-[#F0ECFF] text-[#5B4B92] border-[#CFC3F5]'
                  : failedSyncCount > 0
                    ? 'bg-[#FFE7EE] text-[#B34368] border-[#F0B4C8]'
                    : 'bg-[#FFF5E2] text-[#9E6716] border-[#F0D39A]'
              }`}
            >
              <span className="flex items-center gap-1.5">
                {!isOnline ? <WifiOff size={14} /> : <RefreshCw size={14} className={isFlushing ? 'animate-spin' : ''} />}
                {!isOnline
                  ? `Offline mode — ${pendingSyncCount > 0 ? `${pendingSyncCount} saved locally` : 'entries will save locally'}`
                  : failedSyncCount > 0
                    ? `${failedSyncCount} entry needs retry to sync`
                    : `Syncing ${pendingSyncCount} pending ${pendingSyncCount === 1 ? 'entry' : 'entries'}...`}
              </span>
              {isOnline && (pendingSyncCount > 0 || failedSyncCount > 0) && (
                <button
                  type="button"
                  onClick={flushQueueNow}
                  className="px-2.5 py-1 rounded-full bg-white text-care-text shadow-sm hover:bg-care-soft"
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-2xl lg:max-w-3xl mx-auto px-4 sm:px-6 pt-3 bottom-nav-spacer lg:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-care-primary/20 shadow-nav pb-safe"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 px-2 pt-1.5">
          {navItems.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all ${
                  isActive
                    ? isDudu
                      ? 'text-[#8C6248]'
                      : 'text-care-button'
                    : 'text-care-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`p-1.5 rounded-2xl transition-colors ${
                      isActive
                        ? isDudu
                          ? 'bg-[#F3EAE4]'
                          : 'bg-care-soft'
                        : 'bg-transparent'
                    }`}
                  >
                    <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                  </span>
                  <span className="text-[10px] font-bold mt-0.5">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
