import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAutopilotStore, resolveRoute } from '../store/autopilot'
import {
  approveOverride,
  connectIntegration,
  createRequest,
  failoverToCa,
  renewCertificate,
  retryExceptionNow,
  setAutomationEnabled,
} from '../mocks/api'
import {
  clearField,
  clearSpotlight,
  clickAt,
  hoverCornerSafe,
  moveTo,
  scrollBy,
  scrollTop,
  selectValue,
  sleep,
  spotlight,
  typeInto,
} from '../lib/autopilot-motion'

const DEMO_REQUEST = {
  domain: 'www.mississippi.org',
  agency: 'MDA' as const,
  serverType: 'IIS' as const,
  certType: 'Internal' as const,
  contactEmail: 'certs@mda.ms.gov',
  justification:
    'Autopilot demo submission — showcases automated CertFlow pipeline.',
}

const MDA_WILDCARD_TRACKING_ID = 'CF-2026-0418-A3F2'
const MDA_WILDCARD_REQUEST_ID = 'r-001'

const MDA_DNS_TRACKING_ID = 'CF-2026-0419-D8E2'
const MDA_DNS_REQUEST_ID = 'r-002'

const MDA_CAA_TRACKING_ID = 'CF-2026-0419-F5C1'
const MDA_CAA_REQUEST_ID = 'r-003'

export function AutopilotController() {
  const status = useAutopilotStore((s) => s.status)
  const stepIndex = useAutopilotStore((s) => s.stepIndex)
  const script = useAutopilotStore((s) => s.script)
  const context = useAutopilotStore((s) => s.context)
  const advance = useAutopilotStore((s) => s.advance)
  const setContext = useAutopilotStore((s) => s.setContext)

  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const timerRef = useRef<number | null>(null)
  const actionRanRef = useRef<Set<string>>(new Set())
  // Remaining ms for the current step if it was paused.
  // null => "start fresh" (full step duration)
  const remainingRef = useRef<number | null>(null)
  const stepStartRef = useRef<number>(0)

  // Reset remaining + clear any leftover spotlight when step changes
  const setSpotlight = useAutopilotStore((s) => s.setSpotlight)
  useEffect(() => {
    remainingRef.current = null
    setSpotlight(null)
  }, [stepIndex, setSpotlight])

  useEffect(() => {
    if (status === 'paused') {
      // freeze the timer and preserve remaining
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        const elapsed = Date.now() - stepStartRef.current
        const base =
          remainingRef.current !== null
            ? remainingRef.current
            : script[stepIndex]?.durationMs ?? 0
        remainingRef.current = Math.max(0, base - elapsed)
        timerRef.current = null
      }
      return
    }
    if (status !== 'running') {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
      return
    }
    const step = script[stepIndex]
    if (!step) return

    if (step.route) {
      const resolved = resolveRoute(step.route, context)
      if (
        resolved &&
        !resolved.includes(':') &&
        resolved !== location.pathname
      ) {
        navigate(resolved)
      }
    }

    const runId = `${stepIndex}-${step.id}`
    if (step.actionId && !actionRanRef.current.has(runId)) {
      actionRanRef.current.add(runId)
      void runAction(step.actionId, {
        setContext,
        queryClient,
        navigate,
      })
    }

    // Start or resume timer
    const duration =
      remainingRef.current !== null ? remainingRef.current : step.durationMs
    stepStartRef.current = Date.now()
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      remainingRef.current = null
      advance()
    }, duration)

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, stepIndex, script])

  useEffect(() => {
    if (status === 'idle' || status === 'finished') {
      actionRanRef.current.clear()
    }
  }, [status])

  // Global listener: whenever a pipeline delivers, force React Query to refetch
  // so the new cert shows up on the Dashboard with its highlight.
  useEffect(() => {
    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ['certs'] })
      queryClient.invalidateQueries({ queryKey: ['summary'] })
      queryClient.invalidateQueries({ queryKey: ['requests'] })
      queryClient.refetchQueries({ queryKey: ['certs'] })
    }
    window.addEventListener('certflow:cert-delivered', handler)
    return () =>
      window.removeEventListener('certflow:cert-delivered', handler)
  }, [queryClient])

  return null
}

interface ActionHelpers {
  setContext: (k: string, v: string) => void
  queryClient: ReturnType<typeof useQueryClient>
  navigate: ReturnType<typeof useNavigate>
}

async function runAction(id: string, h: ActionHelpers) {
  switch (id) {
    case 'browse-inventory': {
      await sleep(400)
      await moveTo('main table tbody tr:nth-child(2)', { label: 'Live inventory' })
      await sleep(500)
      await scrollBy('main table', 260, 1000)
      await moveTo('main table tbody tr:nth-child(7)', { label: null as unknown as string })
      await sleep(600)
      await scrollTop('main', 800)
      await hoverCornerSafe()
      break
    }
    case 'use-search': {
      await sleep(400)
      await typeInto('#global-search', 'mississippi', {
        charDelayMs: 80,
        label: 'Search',
      })
      await sleep(1800)
      await moveTo('main table tbody tr:first-child td:first-child', {
        label: 'Filtered result',
      })
      await sleep(1200)
      await clearField('#global-search')
      await sleep(500)
      await hoverCornerSafe()
      break
    }
    case 'click-renew': {
      await sleep(400)
      await spotlight('[data-autopilot="renew-row-c-001"]', {
        caption: 'One-click renewal — no form, metadata reused',
        holdMs: 1100,
      })
      // c-001 is www.mississippi.org — 6 days left — should have the renew icon
      await clickAt('[data-autopilot="renew-row-c-001"]', {
        label: 'Renew now',
        triggerClick: false,
      })
      const req = await renewCertificate('c-001')
      if (req) {
        h.setContext('renewTrackingId', req.trackingId)
      }
      h.queryClient.invalidateQueries({ queryKey: ['certs'] })
      h.queryClient.invalidateQueries({ queryKey: ['summary'] })
      h.queryClient.invalidateQueries({ queryKey: ['requests'] })
      await sleep(300)
      clearSpotlight()
      if (req) h.navigate(`/request/confirmation/${req.trackingId}`)
      await hoverCornerSafe()
      break
    }
    case 'view-activity-log': {
      await sleep(500)
      await scrollBy('main', 200, 1200)
      await sleep(900)
      await moveTo('[class*="cert-row"] , main ol li:nth-child(3)', {
        label: 'Live audit',
      }).catch(() => null)
      await sleep(800)
      await scrollBy('main', 240, 1200)
      await hoverCornerSafe()
      break
    }
    case 'fill-demo-form': {
      await sleep(400)
      await typeInto('#domain', DEMO_REQUEST.domain, {
        charDelayMs: 32,
        label: 'Domain',
      })
      await sleep(150)
      await selectValue('#agency', DEMO_REQUEST.agency, { label: 'Agency' })
      await sleep(150)
      await typeInto('#contactEmail', DEMO_REQUEST.contactEmail, {
        charDelayMs: 28,
        label: 'Contact',
      })
      await sleep(150)
      await typeInto('#justification', DEMO_REQUEST.justification, {
        charDelayMs: 16,
        label: 'Justification',
      })
      await sleep(250)
      // Click submit visually; do real submission via API to avoid race with RHF state
      await clickAt('button[type="submit"]', {
        label: 'Submit',
        triggerClick: false,
      })
      const req = await createRequest(DEMO_REQUEST)
      h.setContext('trackingId', req.trackingId)
      h.queryClient.invalidateQueries({ queryKey: ['requests'] })
      h.queryClient.invalidateQueries({ queryKey: ['summary'] })
      h.queryClient.invalidateQueries({ queryKey: ['certs'] })
      await sleep(300)
      h.navigate(`/request/confirmation/${req.trackingId}`)
      await hoverCornerSafe()
      break
    }
    case 'break-glass-demo': {
      await sleep(300)
      // Spotlight the break-glass panel first
      await spotlight('[data-autopilot="pause"]', {
        caption: 'Break-glass · pause all automation instantly',
        holdMs: 900,
      })
      clearSpotlight()
      // Step 1: click Pause to open the reason dialog
      await clickAt('[data-autopilot="pause"]', {
        label: 'Open pause dialog',
        triggerClick: true,
      })
      await sleep(350)
      // Step 2: type the reason (input has autoFocus)
      await typeInto('input[placeholder*="Reason"]', 'CA credential rotation drill', {
        charDelayMs: 38,
        label: 'Reason',
      })
      await sleep(200)
      // Step 3: confirm — clicks the danger Pause button in the inline form
      await clickAt('button:has-text("Pause")', {
        label: 'Confirm pause',
        triggerClick: true,
      })
      // Let the UI settle — audience sees "Automation: PAUSED" in amber
      await sleep(1800)
      // Resume
      await clickAt('[data-autopilot="resume"]', {
        label: 'Resume automation',
        triggerClick: true,
      })
      await sleep(400)
      await hoverCornerSafe()
      break
    }
    case 'inspect-and-retry-dns': {
      await sleep(300)
      await spotlight(`[data-autopilot="exception-row-${MDA_DNS_REQUEST_ID}"]`, {
        caption: 'MDA · grants.mississippi.org · DNS propagation delay',
        holdMs: 900,
      })
      clearSpotlight()
      await clickAt(`[data-autopilot="exception-row-${MDA_DNS_REQUEST_ID}"]`, {
        label: 'MDA · DNS failure',
        triggerClick: true,
      })
      await sleep(500)
      await clickAt('[data-autopilot="retry-now"]', {
        label: 'Retry now',
        triggerClick: false,
      })
      await retryExceptionNow(MDA_DNS_REQUEST_ID)
      h.queryClient.invalidateQueries({ queryKey: ['requests'] })
      h.queryClient.invalidateQueries({ queryKey: ['summary'] })
      await sleep(700)
      await hoverCornerSafe()
      break
    }
    case 'approve-dps-override': {
      await sleep(400)
      await spotlight(`[data-autopilot="exception-row-${MDA_WILDCARD_REQUEST_ID}"]`, {
        caption: 'MDA · *.internal.mississippi.org · wildcard needs approval',
        holdMs: 800,
      })
      clearSpotlight()
      await clickAt(`[data-autopilot="exception-row-${MDA_WILDCARD_REQUEST_ID}"]`, {
        label: 'Select exception',
        triggerClick: true,
      })
      await sleep(500)
      await clickAt('[data-autopilot="approve-override"]', {
        label: 'Approve Override',
        triggerClick: false,
      })
      await approveOverride(MDA_WILDCARD_REQUEST_ID)
      h.setContext('overrideTrackingId', MDA_WILDCARD_TRACKING_ID)
      h.queryClient.invalidateQueries({ queryKey: ['requests'] })
      h.queryClient.invalidateQueries({ queryKey: ['summary'] })
      await sleep(400)
      h.navigate(`/request/confirmation/${MDA_WILDCARD_TRACKING_ID}`)
      await hoverCornerSafe()
      break
    }
    case 'inspect-dns-exception': {
      await sleep(400)
      await clickAt(`[data-autopilot="exception-row-${MDA_DNS_REQUEST_ID}"]`, {
        label: 'grants.mississippi.org',
        triggerClick: true,
      })
      await hoverCornerSafe()
      break
    }
    case 'retry-dns-now': {
      await sleep(400)
      await clickAt('[data-autopilot="retry-now"]', {
        label: 'Retry Now',
        triggerClick: false,
      })
      await retryExceptionNow(MDA_DNS_REQUEST_ID)
      h.queryClient.invalidateQueries({ queryKey: ['requests'] })
      h.queryClient.invalidateQueries({ queryKey: ['summary'] })
      await sleep(800)
      await hoverCornerSafe()
      break
    }
    case 'inspect-caa-exception': {
      await sleep(400)
      await clickAt(`[data-autopilot="exception-row-${MDA_CAA_REQUEST_ID}"]`, {
        label: 'bizdev.mississippi.org',
        triggerClick: true,
      })
      await hoverCornerSafe()
      break
    }
    case 'failover-mde': {
      await sleep(400)
      await clickAt('[data-autopilot="failover-ca"]', {
        label: 'Failover to DigiCert',
        triggerClick: false,
      })
      await failoverToCa(MDA_CAA_REQUEST_ID, 'DigiCert')
      h.setContext('mdeTrackingId', MDA_CAA_TRACKING_ID)
      h.queryClient.invalidateQueries({ queryKey: ['requests'] })
      h.queryClient.invalidateQueries({ queryKey: ['summary'] })
      await sleep(400)
      h.navigate(`/request/confirmation/${MDA_CAA_TRACKING_ID}`)
      await hoverCornerSafe()
      break
    }
    case 'connect-slack': {
      await sleep(400)
      // Filter to Notifications so Slack is prominent
      await clickAt('button:has-text("Notifications")', {
        label: 'Notifications filter',
        triggerClick: true,
      }).catch(() => null)
      await sleep(500)
      // Spotlight the Slack card to show it's disconnected
      await spotlight('[data-autopilot="integration-slack"]', {
        caption: 'Slack · not connected yet',
        holdMs: 1100,
      })
      clearSpotlight()
      await sleep(200)
      // Open the Slack drawer
      await clickAt('[data-autopilot="integration-slack"]', {
        label: 'Open Slack drawer',
        triggerClick: true,
      }).catch(() => null)
      await sleep(700)
      // Click Connect — the drawer mutation calls connectIntegration which sets _slackConnected
      await clickAt('button:has-text("Connect")', {
        label: 'Connect Slack',
        triggerClick: true,
      }).catch(() => null)
      await connectIntegration('slack')
      h.queryClient.invalidateQueries({ queryKey: ['integrations'] })
      await sleep(800)
      // Spotlight the now-connected status badge
      await spotlight('[data-autopilot="integration-drawer-close"]', {
        caption: '✓ Slack connected · per-agency channels live',
        holdMs: 900,
      }).catch(() => null)
      clearSpotlight()
      await sleep(300)
      await clickAt('[data-autopilot="integration-drawer-close"]', {
        label: 'Close drawer',
        triggerClick: true,
      }).catch(() => null)
      await hoverCornerSafe()
      break
    }
    case 'show-flowchart': {
      // Give the page a beat to render, then click the Flowchart tab so
      // the second-pipeline beat shows the architecture view rather than the timeline.
      await sleep(900)
      await clickAt('[data-tab="flowchart"]', {
        label: 'Flowchart view',
        triggerClick: true,
      }).catch(() => null)
      await sleep(500)
      await hoverCornerSafe()
      break
    }
    case 'tour-agencies': {
      await sleep(500)
      // Pan over the directory: hover a couple rows to draw attention
      await moveTo('[data-autopilot="tenant-row-MDA"]', {
        label: 'Multi-tenant directory',
      }).catch(() => null)
      await sleep(700)
      await moveTo('[data-autopilot="tenant-row-MDOT"]', {
        label: null as unknown as string,
      }).catch(() => null)
      await sleep(600)
      // Click DPS — High-Security tier with a real approver chain & policy
      await clickAt('[data-autopilot="tenant-row-DPS"]', {
        label: 'DPS · High-Security tier',
        triggerClick: true,
      }).catch(() => null)
      await sleep(1500)
      // Scroll to surface policy assignment + chargeback panel
      await scrollBy('main', 300, 1100)
      await sleep(800)
      await hoverCornerSafe()
      break
    }
    case 'tour-integrations': {
      await sleep(500)
      // Reset filter to All so all integrations are visible
      await clickAt('button:has-text("All")', {
        label: 'All filter',
        triggerClick: true,
      }).catch(() => null)
      await sleep(400)
      await spotlight('[data-autopilot="integration-servicenow"]', {
        caption: 'Auto-creates incident tickets on exception',
        holdMs: 1200,
      })
      await spotlight('[data-autopilot="integration-splunk"]', {
        caption: 'Forwards every audit event · 4,781/24h',
        holdMs: 1200,
      })
      await spotlight('[data-autopilot="integration-entra"]', {
        caption: 'SAML federation · group → role mapping',
        holdMs: 1000,
      })
      await spotlight('[data-autopilot="integration-slack"]', {
        caption: 'Slack · wired · per-agency channels active',
        holdMs: 1000,
      })
      clearSpotlight()
      await hoverCornerSafe()
      break
    }
    case 'tour-reports': {
      await sleep(500)
      // KPIs are at top — let viewer absorb them, then pan the chart
      await moveTo('main h1', { label: 'Executive view' }).catch(() => null)
      await sleep(900)
      // Scroll down to chart + agency leaderboard
      await scrollBy('main', 250, 1000)
      await sleep(1200)
      // Continue to attestation packs
      await scrollBy('main', 500, 1300)
      await sleep(1500)
      // Land on scheduled reports
      await scrollBy('main', 350, 1100)
      await sleep(900)
      await hoverCornerSafe()
      break
    }
  }
}
