import type { AutopilotStep } from '../store/autopilot'

export const AUTOPILOT_SCRIPT: AutopilotStep[] = [
  // ── Act 1: Live inventory ──────────────────────────────────────────
  {
    id: 'intro',
    narration: 'CertFlow · PKI Automation for Mississippi',
    route: '/',
    durationMs: 6000,
    overlayPosition: 'bottom',
  },
  {
    id: 'inventory',
    narration: 'Live inventory · pilot cohort · scales to all 150 MS agencies',
    route: '/',
    actionId: 'browse-inventory',
    durationMs: 9000,
    overlayPosition: 'top-right',
  },
  // ── Act 2: Zero-touch renewal ──────────────────────────────────────
  {
    id: 'renew-click',
    narration: 'One-click renewal · no form, metadata reused',
    route: '/',
    actionId: 'click-renew',
    durationMs: 7000,
    overlayPosition: 'bottom-right',
  },
  {
    id: 'renew-pipeline',
    narration: 'Pipeline races to delivery · zero human input',
    route: '/request/confirmation/:renewTrackingId',
    durationMs: 11000,
    overlayPosition: 'top-right',
  },
  // ── Act 3: New request end-to-end ─────────────────────────────────
  {
    id: 'fill-form',
    narration: 'Agency submits · 2 fields, rest auto-filled from Cognito',
    route: '/request/new',
    actionId: 'fill-demo-form',
    durationMs: 11000,
    overlayPosition: 'bottom-right',
  },
  {
    id: 'pipeline',
    narration: 'Pipeline in flight · 25 Lambda steps · architecture view',
    route: '/request/confirmation/:trackingId',
    actionId: 'show-flowchart',
    durationMs: 13000,
    overlayPosition: 'top-right',
  },
  // ── Act 4: Exception handling ──────────────────────────────────────
  {
    id: 'exceptions',
    narration: 'Exception queue · CertFlow catches what automation can\'t self-heal',
    route: '/admin',
    durationMs: 6000,
    overlayPosition: 'bottom-right',
  },
  {
    id: 'retry-dns',
    narration: 'Transient DNS failure · one-click self-heal',
    route: '/admin',
    actionId: 'inspect-and-retry-dns',
    durationMs: 8000,
    overlayPosition: 'top-right',
  },
  // ── Act 5: Break-glass ────────────────────────────────────────────
  {
    id: 'break-glass',
    narration: 'Break-glass · ITS can pause all automation instantly',
    route: '/admin',
    actionId: 'break-glass-demo',
    durationMs: 10000,
    overlayPosition: 'bottom',
  },
  // ── Act 6: Slack connect → live toast ────────────────────────────
  {
    id: 'connect-slack',
    narration: 'Wiring Slack · per-agency channels in seconds',
    route: '/admin/integrations',
    actionId: 'connect-slack',
    durationMs: 10000,
    overlayPosition: 'bottom-right',
  },
  {
    id: 'approve-override',
    narration: 'DPS override · governance-gated · requires human approval',
    route: '/admin',
    actionId: 'approve-dps-override',
    durationMs: 6000,
    overlayPosition: 'bottom-right',
  },
  {
    id: 'override-flight',
    narration: 'Cert delivered · Slack notifies the agency channel live',
    route: '/request/confirmation/:overrideTrackingId',
    durationMs: 12000,
    overlayPosition: 'top-right',
  },
  // ── Act 7: Visibility ─────────────────────────────────────────────
  {
    id: 'activity-log',
    narration: 'Every action logged · tamper-proof · exportable for auditors',
    route: '/activity',
    actionId: 'view-activity-log',
    durationMs: 8000,
    overlayPosition: 'top-right',
  },
  {
    id: 'admin-agencies',
    narration: 'Multi-tenant · each agency gets its own policy tier & quota',
    route: '/admin/tenants',
    actionId: 'tour-agencies',
    durationMs: 10000,
    overlayPosition: 'bottom-right',
  },
  {
    id: 'admin-integrations',
    narration: 'ServiceNow · Splunk · Entra · Slack · plugs into MS infrastructure',
    route: '/admin/integrations',
    actionId: 'tour-integrations',
    durationMs: 9000,
    overlayPosition: 'bottom-right',
  },
  {
    id: 'admin-reports',
    narration: 'Executive reports · same audit log feeds SOC 2 and FISMA',
    route: '/admin/reports',
    actionId: 'tour-reports',
    durationMs: 10000,
    overlayPosition: 'bottom-right',
  },
  // ── Fin ──────────────────────────────────────────────────────────
  {
    id: 'outro',
    narration: 'Zero-touch PKI · fully audited · enterprise-ready · $400/mo',
    route: '/',
    durationMs: 7000,
    overlayPosition: 'bottom',
  },
]
