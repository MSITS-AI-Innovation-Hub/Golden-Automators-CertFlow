import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Inbox,
  Activity,
  LifeBuoy,
  Settings,
  Building2,
  Plug,
  BarChart3,
} from 'lucide-react'
import { cn } from '../../lib/cn'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  badge?: number
  admin?: boolean
}

const WORKSPACE: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/activity', label: 'Activity', icon: Activity },
]

const ADMINISTRATION: NavItem[] = [
  { to: '/admin', label: 'Exceptions', icon: Inbox, admin: true, badge: 3 },
  { to: '/admin/tenants', label: 'Agencies', icon: Building2, admin: true },
  { to: '/admin/integrations', label: 'Integrations', icon: Plug, admin: true },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3, admin: true },
]

const SECONDARY: NavItem[] = [
  { to: '/help', label: 'Help', icon: LifeBuoy },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ isAdmin = true }: { isAdmin?: boolean }) {
  const workspace = WORKSPACE.filter((n) => !n.admin || isAdmin)
  const admin = ADMINISTRATION.filter((n) => !n.admin || isAdmin)
  return (
    <aside className="row-span-2 bg-bg-sidebar border-r border-border flex flex-col">
      <div className="px-5 py-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <img
            src="/ms-logo.png"
            alt="State of Mississippi"
            className="h-9 w-9 object-contain logo-dark-invert shrink-0"
          />
          <div>
            <div className="text-[11px] font-bold text-text tracking-wide uppercase">MDA</div>
            <div className="text-[10px] text-text-muted leading-tight">Development Authority</div>
          </div>
        </div>
        <div className="text-[11px] text-text-muted mt-2.5 font-medium">
          Certificate Management
        </div>
      </div>

      <nav className="flex-1 py-4 flex flex-col gap-0.5 overflow-y-auto">
        <div className="px-3 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-text-dim">
          Workspace
        </div>
        {workspace.map((item) => (
          <SidebarLink key={item.to} item={item} />
        ))}
        {admin.length > 0 && (
          <>
            <div className="px-3 pt-4 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-text-dim">
              Administration
            </div>
            {admin.map((item) => (
              <SidebarLink key={item.to} item={item} />
            ))}
          </>
        )}
      </nav>

      <div className="py-3 border-t border-border flex flex-col gap-0.5">
        {SECONDARY.map((item) => (
          <SidebarLink key={item.to} item={item} />
        ))}
      </div>

      <PartnershipBlock />

      <div className="px-4 py-3 border-t border-border">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent/40 to-accent/10 border border-accent/40 flex items-center justify-center text-[11px] font-semibold text-accent">
            RB
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-text truncate">
              Riad Benyamna
            </div>
            <div className="text-[10px] text-text-dim font-mono truncate">
              its.admin@ms.gov
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[9px] text-text-dim flex-wrap">
          <NavLink to="/privacy" className="hover:text-accent">Privacy</NavLink>
          <span>·</span>
          <NavLink to="/terms" className="hover:text-accent">Terms</NavLink>
          <span>·</span>
          <NavLink to="/security" className="hover:text-accent">Security</NavLink>
        </div>
      </div>
    </aside>
  )
}

function PartnershipBlock() {
  return (
    <div className="px-5 py-3 border-t border-border space-y-2">
      <div className="flex items-center gap-2.5">
        <span className="text-[10px] font-semibold tracking-widest uppercase text-text-dim">
          Powered by
        </span>
        <img
          src="/aws-logo.png"
          alt="Amazon Web Services"
          className="h-5 w-auto object-contain logo-dark-invert"
        />
      </div>
      <div className="text-[9px] tracking-wider uppercase text-text-dim leading-tight">
        Built for the MS AI Innovation Hub
        <br />
        <span className="text-text-dim/70 normal-case tracking-normal">
          Per Executive Order 1584
        </span>
      </div>
    </div>
  )
}

function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end
      className={({ isActive }) =>
        cn(
          'relative mx-2 px-3 py-2 flex items-center gap-2.5 text-sm rounded-md transition-colors',
          isActive
            ? 'bg-accent-soft text-accent'
            : 'text-text-muted hover:text-text hover:bg-bg-subtle',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-accent"
              aria-hidden
            />
          )}
          <Icon size={16} strokeWidth={2} />
          <span className="flex-1">{item.label}</span>
          {item.badge !== undefined && item.badge > 0 && (
            <span
              className={cn(
                'text-[10px] font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center',
                isActive
                  ? 'bg-accent text-white'
                  : 'bg-status-danger/15 text-status-danger',
              )}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}
