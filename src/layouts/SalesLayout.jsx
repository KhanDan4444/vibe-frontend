import { Suspense, useMemo, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Building2, DollarSign, LayoutDashboard, Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher';
import UserProfileMenu from '../components/UserProfileMenu';
import BrandLogo from '../components/BrandLogo';
import SidebarBrandHeader from '../components/SidebarBrandHeader';
import SidebarTooltip from '../components/SidebarTooltip';
import {
  overlayBackdrop,
  shellHeader,
  shellPage,
  sidebarNavActive,
  sidebarNavIdle,
  sidebarIconIdle,
  sidebarSurface,
} from '../utils/surfaceClasses';
import {
  useSidebarCollapsed,
  SIDEBAR_LABEL_VISIBLE,
  SIDEBAR_LABEL_HIDDEN,
} from '../hooks/useSidebarCollapsed';

function SidebarLink({ active, to, onClick, icon: Icon, label, railCompact = false, labelsVisible = true }) {
  const className = `relative flex w-full items-center rounded-lg text-sm font-medium transition-[background-color,color,padding,gap] duration-[180ms] motion-reduce:transition-none ${
    railCompact ? 'h-11 justify-center gap-0 px-0' : 'min-h-[44px] gap-3 px-3 py-3'
  } ${active ? sidebarNavActive : sidebarNavIdle}`;

  const inner = (
    <>
      <Icon className="h-5 w-5 shrink-0" />
      <span className={`truncate ${labelsVisible ? SIDEBAR_LABEL_VISIBLE : SIDEBAR_LABEL_HIDDEN}`}>{label}</span>
    </>
  );

  return (
    <SidebarTooltip label={label} enabled={railCompact}>
      <Link to={to} onClick={onClick} className={className} aria-label={railCompact ? label : undefined}>
        {inner}
      </Link>
    </SidebarTooltip>
  );
}

export default function SalesLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    collapsed,
    toggleCollapsed,
    showLabels,
    compact,
    asideClassName,
    contentPadClass,
    shortcutHint,
    shortcutCoachOpen,
    dismissShortcutCoach,
    collapseToggleRef,
  } = useSidebarCollapsed();

  const section = location.pathname.startsWith('/sales/register')
    ? 'register'
    : location.pathname.startsWith('/sales/revenue')
      ? 'revenue'
      : 'dashboard';
  const navItems = useMemo(
    () => [
      { section: 'dashboard', to: '/sales', icon: LayoutDashboard, labelKey: 'nav.dashboard' },
      { section: 'register', to: '/sales/register', icon: Building2, labelKey: 'sales.registerGym' },
      { section: 'revenue', to: '/sales/revenue', icon: DollarSign, labelKey: 'nav.revenue' },
    ],
    []
  );

  return (
    <div className={`${shellPage} flex h-[100dvh] flex-col overflow-hidden`}>
      <header className={`safe-top z-40 flex h-14 min-h-[3.5rem] shrink-0 items-center justify-between px-4 lg:hidden ${shellHeader}`}>
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="-ml-1 rounded-lg p-2.5 text-app-text active:bg-app-raised"
          aria-label={t('common.openMenu')}
        >
          <Menu className="h-6 w-6" />
        </button>
        <div className="flex items-center gap-0.5">
          <LanguageSwitcher compact />
          <UserProfileMenu compact />
        </div>
      </header>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className={`fixed inset-0 ${overlayBackdrop}`} onClick={() => setSidebarOpen(false)} />
          <div className={`relative flex w-full max-w-xs flex-col p-6 ${sidebarSurface}`}>
            <button type="button" onClick={() => setSidebarOpen(false)} className={`absolute right-4 top-4 ${sidebarIconIdle}`}>
              <X className="h-6 w-6" />
            </button>
            <div className="mb-7 mt-1">
              <BrandLogo to="/sales" onClick={() => setSidebarOpen(false)} />
            </div>
            <nav className="mb-auto space-y-1">
              {navItems.map((item) => (
                <SidebarLink
                  key={item.section}
                  active={section === item.section}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  icon={item.icon}
                  label={t(item.labelKey)}
                />
              ))}
            </nav>
          </div>
        </div>
      ) : null}

      <aside className={`${asideClassName} ${sidebarSurface}`} aria-expanded={!collapsed}>
        <SidebarBrandHeader
          logoTo="/sales"
          showLabels={showLabels}
          compact={compact}
          collapsed={collapsed}
          toggleCollapsed={toggleCollapsed}
          shortcutHint={shortcutHint}
          shortcutCoachOpen={shortcutCoachOpen}
          dismissShortcutCoach={dismissShortcutCoach}
          collapseToggleRef={collapseToggleRef}
        />
        <nav className={`flex-1 ${showLabels ? 'space-y-1' : 'space-y-0.5 px-0.5'}`}>
          {navItems.map((item) => (
            <SidebarLink
              key={item.section}
              active={section === item.section}
              to={item.to}
              icon={item.icon}
              label={t(item.labelKey)}
              railCompact={compact}
              labelsVisible={showLabels}
            />
          ))}
        </nav>
      </aside>

      <div className={`flex min-h-0 flex-1 flex-col transition-[padding] duration-[180ms] ease-out motion-reduce:transition-none ${contentPadClass}`}>
        <div className={`z-10 hidden h-16 shrink-0 items-center justify-end px-8 lg:flex ${shellHeader}`}>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <UserProfileMenu />
          </div>
        </div>
        <main className="safe-bottom app-page min-h-0 flex-1 space-y-8 overflow-y-auto overscroll-y-contain p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<div className="py-10 text-sm text-app-muted">{t('common.loading')}</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
