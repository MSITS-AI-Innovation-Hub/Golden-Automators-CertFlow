import { useMemo } from 'react'
import type { PipelineStep, TimelineKind } from '../types'
import { cn } from '../lib/cn'

interface PipelineFlowchartProps {
  steps: PipelineStep[]
  ca?: string
}

type NodeKey =
  | TimelineKind
  | 'AGENT'
  | 'SECRETS'
  | 'CA'
  | 'S3'
  | 'SNS'
  | 'DDB'
  | 'TARGET'
  | 'FORTI'

interface FlowNodeDef {
  key: NodeKey
  title: string
  sub: string
  x: number
  y: number
  kind?: TimelineKind
  variant: 'main' | 'service' | 'agent' | 'external'
}

const W = 900
const H = 580
const NODE_W = 200
const NODE_H = 34
const SVC_W = 150
const SVC_H = 30

// Main column centered at x=350, side services at x=80 / x=660
const NODES: FlowNodeDef[] = [
  { key: 'AGENT', title: 'Agency user', sub: 'web form', x: 350, y: 4, variant: 'agent' },
  { key: 'REQUEST_SUBMITTED', title: 'CertFlow API', sub: 'POST /requests', x: 350, y: 42, kind: 'REQUEST_SUBMITTED', variant: 'main' },
  { key: 'POLICY_CHECK', title: 'CheckPolicy', sub: 'allowlist · rate limit', x: 350, y: 80, kind: 'POLICY_CHECK', variant: 'main' },
  { key: 'CAA_PRECHECK', title: 'CAA pre-check', sub: 'dig CAA · fail-fast', x: 350, y: 118, kind: 'CAA_PRECHECK', variant: 'main' },
  { key: 'CSR_GENERATED', title: 'GenerateCSR', sub: 'RSA-2048 keypair', x: 350, y: 156, kind: 'CSR_GENERATED', variant: 'main' },
  { key: 'CA_SUBMITTED', title: 'SubmitToCA', sub: 'POST to CA', x: 350, y: 194, kind: 'CA_SUBMITTED', variant: 'main' },
  { key: 'CA_VALIDATING', title: 'Validation', sub: 'pre-validated *.ms.gov', x: 350, y: 232, kind: 'CA_VALIDATING', variant: 'main' },
  { key: 'CA_ISSUED', title: 'RetrieveCert', sub: 'webhook task-token', x: 350, y: 270, kind: 'CA_ISSUED', variant: 'main' },
  { key: 'PFX_BUNDLED', title: 'BundlePFX', sub: 'seal password', x: 350, y: 308, kind: 'PFX_BUNDLED', variant: 'main' },
  { key: 'INSTALLED', title: 'InstallToServer', sub: 'WinRM + certlm', x: 350, y: 346, kind: 'INSTALLED', variant: 'main' },
  { key: 'BINDING_UPDATED', title: 'BindSite', sub: 'New-IISBinding', x: 350, y: 384, kind: 'BINDING_UPDATED', variant: 'main' },
  { key: 'VERIFIED_LIVE', title: 'VerifyTLS', sub: 'openssl s_client probe', x: 350, y: 422, kind: 'VERIFIED_LIVE', variant: 'main' },
  { key: 'FORTIMANAGER_SYNCED', title: 'FortiManagerSync', sub: 'REST API (external)', x: 350, y: 460, kind: 'FORTIMANAGER_SYNCED', variant: 'main' },
  { key: 'DELIVERED', title: 'DeliverToAgency', sub: 'SNS · cert live', x: 350, y: 498, kind: 'DELIVERED', variant: 'main' },

  // Right column (services) — pair y with the matching main node
  { key: 'SECRETS', title: 'Secrets Manager', sub: 'KMS · rotated 90d', x: 660, y: 156, variant: 'service' },
  { key: 'S3', title: 'S3 PFX', sub: 'SSE-KMS · Object Lock', x: 660, y: 308, variant: 'service' },
  { key: 'TARGET', title: 'Target Server', sub: 'agency IIS · MDAWEB19', x: 660, y: 346, variant: 'external' },
  { key: 'FORTI', title: 'FortiManager', sub: 'agency appliance', x: 660, y: 460, variant: 'external' },
  { key: 'SNS', title: 'SNS → email', sub: 'secure download link', x: 660, y: 498, variant: 'service' },

  // Left column (external CA)
  { key: 'CA', title: 'CA', sub: 'mTLS · egress allowlist', x: 80, y: 232, variant: 'external' },

  // Bottom audit
  { key: 'DDB', title: 'AuditLog', sub: 'append-only · Object Lock', x: 80, y: 498, variant: 'service' },
]

interface EdgeDef {
  from: NodeKey
  to: NodeKey
  // For animation: consider edge "active" when the source step is active/done
  activationKind: TimelineKind
  dashed?: boolean
  bidir?: boolean
  label?: string
}

const EDGES: EdgeDef[] = [
  { from: 'AGENT', to: 'REQUEST_SUBMITTED', activationKind: 'REQUEST_SUBMITTED' },
  { from: 'REQUEST_SUBMITTED', to: 'POLICY_CHECK', activationKind: 'POLICY_CHECK' },
  { from: 'POLICY_CHECK', to: 'CAA_PRECHECK', activationKind: 'CAA_PRECHECK' },
  { from: 'CAA_PRECHECK', to: 'CSR_GENERATED', activationKind: 'CSR_GENERATED' },
  { from: 'CSR_GENERATED', to: 'SECRETS', activationKind: 'CSR_GENERATED', label: 'key' },
  { from: 'CSR_GENERATED', to: 'CA_SUBMITTED', activationKind: 'CA_SUBMITTED' },
  { from: 'CA_SUBMITTED', to: 'CA', activationKind: 'CA_SUBMITTED', label: 'CSR', bidir: true },
  { from: 'CA_SUBMITTED', to: 'CA_VALIDATING', activationKind: 'CA_VALIDATING' },
  { from: 'CA', to: 'CA_VALIDATING', activationKind: 'CA_VALIDATING', dashed: true, label: 'DNS' },
  { from: 'CA_VALIDATING', to: 'CA_ISSUED', activationKind: 'CA_ISSUED' },
  { from: 'CA', to: 'CA_ISSUED', activationKind: 'CA_ISSUED', label: 'cert' },
  { from: 'CA_ISSUED', to: 'PFX_BUNDLED', activationKind: 'PFX_BUNDLED' },
  { from: 'SECRETS', to: 'PFX_BUNDLED', activationKind: 'PFX_BUNDLED', dashed: true, label: 'fetch' },
  { from: 'PFX_BUNDLED', to: 'S3', activationKind: 'PFX_BUNDLED', label: 'PFX' },
  { from: 'PFX_BUNDLED', to: 'INSTALLED', activationKind: 'INSTALLED' },
  { from: 'INSTALLED', to: 'TARGET', activationKind: 'INSTALLED', label: 'PFX push' },
  { from: 'INSTALLED', to: 'BINDING_UPDATED', activationKind: 'BINDING_UPDATED' },
  { from: 'BINDING_UPDATED', to: 'VERIFIED_LIVE', activationKind: 'VERIFIED_LIVE' },
  { from: 'VERIFIED_LIVE', to: 'TARGET', activationKind: 'VERIFIED_LIVE', label: 'probe', dashed: true },
  { from: 'VERIFIED_LIVE', to: 'FORTIMANAGER_SYNCED', activationKind: 'FORTIMANAGER_SYNCED' },
  { from: 'FORTIMANAGER_SYNCED', to: 'FORTI', activationKind: 'FORTIMANAGER_SYNCED', label: 'sync' },
  { from: 'FORTIMANAGER_SYNCED', to: 'DELIVERED', activationKind: 'DELIVERED' },
  { from: 'DELIVERED', to: 'SNS', activationKind: 'DELIVERED', label: 'email' },
]

// Edges from every step to the audit log (dotted, subtle)
const AUDIT_SOURCES: TimelineKind[] = [
  'POLICY_CHECK',
  'CAA_PRECHECK',
  'CSR_GENERATED',
  'CA_SUBMITTED',
  'CA_VALIDATING',
  'CA_ISSUED',
  'PFX_BUNDLED',
  'INSTALLED',
  'BINDING_UPDATED',
  'VERIFIED_LIVE',
  'FORTIMANAGER_SYNCED',
  'DELIVERED',
]

function getNode(key: NodeKey): FlowNodeDef {
  return NODES.find((n) => n.key === key) ?? NODES[0]
}

function stepStatusFor(
  steps: PipelineStep[],
  kind?: TimelineKind,
): 'done' | 'active' | 'pending' | 'failed' | 'idle' {
  if (!kind) return 'idle'
  return steps.find((s) => s.kind === kind)?.status ?? 'pending'
}

export function PipelineFlowchart({ steps, ca = 'GlobalSign' }: PipelineFlowchartProps) {
  // derive node statuses
  const nodeStatuses = useMemo(() => {
    const map = new Map<NodeKey, 'done' | 'active' | 'pending' | 'failed' | 'idle'>()
    NODES.forEach((n) => {
      if (n.variant === 'agent') {
        map.set(n.key, steps.length > 0 ? 'done' : 'idle')
        return
      }
      if (n.kind) {
        map.set(n.key, stepStatusFor(steps, n.kind))
      } else {
        // Service node: active when its related step is active/done
        map.set(n.key, 'idle')
      }
    })
    // Services lighting rules
    const csrStatus = stepStatusFor(steps, 'CSR_GENERATED')
    const caStatus = stepStatusFor(steps, 'CA_SUBMITTED')
    const valStatus = stepStatusFor(steps, 'CA_VALIDATING')
    const issuedStatus = stepStatusFor(steps, 'CA_ISSUED')
    const pfxStatus = stepStatusFor(steps, 'PFX_BUNDLED')
    const installStatus = stepStatusFor(steps, 'INSTALLED')
    const fortiStatus = stepStatusFor(steps, 'FORTIMANAGER_SYNCED')
    const deliverStatus = stepStatusFor(steps, 'DELIVERED')
    map.set(
      'SECRETS',
      csrStatus === 'done' || pfxStatus === 'done' || pfxStatus === 'active'
        ? 'done'
        : csrStatus === 'active'
          ? 'active'
          : 'pending',
    )
    map.set(
      'CA',
      caStatus === 'active' || valStatus === 'active' || issuedStatus === 'active'
        ? 'active'
        : issuedStatus === 'done'
          ? 'done'
          : caStatus === 'done'
            ? 'done'
            : 'pending',
    )
    map.set('S3', pfxStatus === 'done' ? 'done' : pfxStatus === 'active' ? 'active' : 'pending')
    map.set(
      'TARGET',
      installStatus === 'done'
        ? 'done'
        : installStatus === 'active'
          ? 'active'
          : 'pending',
    )
    map.set(
      'FORTI',
      fortiStatus === 'done'
        ? 'done'
        : fortiStatus === 'active'
          ? 'active'
          : 'pending',
    )
    map.set('SNS', deliverStatus)
    map.set(
      'DDB',
      steps.some((s) => s.status === 'active' || s.status === 'done')
        ? steps.every((s) => s.kind === 'EXCEPTION' || s.status !== 'pending')
          ? 'done'
          : 'active'
        : 'pending',
    )
    return map
  }, [steps])

  function edgeActive(e: EdgeDef): 'done' | 'active' | 'pending' {
    const st = stepStatusFor(steps, e.activationKind)
    if (st === 'active') return 'active'
    if (st === 'done') return 'done'
    return 'pending'
  }

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        style={{ maxHeight: 'calc(100vh - 340px)' }}
      >
        <defs>
          <marker
            id="arrow-accent"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#D97757" />
          </marker>
          <marker
            id="arrow-done"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#6FAE6C" />
          </marker>
          <marker
            id="arrow-dim"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#4D4C49" />
          </marker>
        </defs>

        {/* Audit edges first (bottom layer) */}
        {AUDIT_SOURCES.map((k) => {
          const src = NODES.find((n) => n.kind === k)!
          const dst = getNode('DDB')
          const status = stepStatusFor(steps, k)
          return (
            <AuditEdge
              key={`audit-${k}`}
              src={src}
              dst={dst}
              status={status}
            />
          )
        })}

        {/* Main edges */}
        {EDGES.map((e, i) => {
          const src = getNode(e.from)
          const dst = getNode(e.to)
          const status = edgeActive(e)
          return (
            <Edge
              key={`edge-${i}`}
              src={src}
              dst={dst}
              status={status}
              dashed={e.dashed}
              bidir={e.bidir}
              label={e.label}
            />
          )
        })}

        {/* Nodes (top layer) */}
        {NODES.map((n) => {
          const status = nodeStatuses.get(n.key) ?? 'idle'
          return (
            <FlowNode
              key={n.key}
              def={n}
              status={status}
              ca={ca}
            />
          )
        })}
      </svg>
    </div>
  )
}

function Edge({
  src,
  dst,
  status,
  dashed,
  bidir,
  label,
}: {
  src: FlowNodeDef
  dst: FlowNodeDef
  status: 'done' | 'active' | 'pending'
  dashed?: boolean
  bidir?: boolean
  label?: string
}) {
  const { x: x1, y: y1 } = endpoint(src, dst)
  const { x: x2, y: y2 } = endpoint(dst, src)
  const stroke =
    status === 'active'
      ? '#D97757'
      : status === 'done'
        ? '#6FAE6C'
        : '#4D4C49'
  const marker =
    status === 'active'
      ? 'arrow-accent'
      : status === 'done'
        ? 'arrow-done'
        : 'arrow-dim'
  const dashArray = dashed ? '4 4' : undefined
  const flow = status === 'active'
  const midX = (x1 + x2) / 2
  const midY = (y1 + y2) / 2
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={stroke}
        strokeWidth={status === 'active' ? 2 : 1.4}
        strokeDasharray={flow ? '6 6' : dashArray}
        markerEnd={`url(#${marker})`}
        markerStart={bidir ? `url(#${marker})` : undefined}
        opacity={status === 'pending' ? 0.5 : 1}
      >
        {flow && (
          <animate
            attributeName="stroke-dashoffset"
            values="24;0"
            dur="0.8s"
            repeatCount="indefinite"
          />
        )}
      </line>
      {label && (
        <text
          x={midX}
          y={midY - 5}
          textAnchor="middle"
          className="fill-text-dim"
          style={{
            fontSize: 10,
            fontFamily: 'JetBrains Mono, monospace',
            fill:
              status === 'active'
                ? '#D97757'
                : status === 'done'
                  ? '#6FAE6C'
                  : '#77756F',
          }}
        >
          {label}
        </text>
      )}
    </g>
  )
}

function AuditEdge({
  src,
  dst,
  status,
}: {
  src: FlowNodeDef
  dst: FlowNodeDef
  status: 'done' | 'active' | 'pending' | 'failed' | 'idle'
}) {
  const srcX = src.x
  const srcY = src.y + NODE_H / 2
  const dstX = dst.x + SVC_W / 2
  const dstY = dst.y
  const opacity = status === 'done' ? 0.35 : status === 'active' ? 0.55 : 0.12
  return (
    <path
      d={`M ${srcX} ${srcY} Q ${(srcX + dstX) / 2 - 30} ${(srcY + dstY) / 2 + 40}, ${dstX} ${dstY}`}
      stroke="#77756F"
      strokeWidth={1}
      strokeDasharray="2 4"
      fill="none"
      opacity={opacity}
    />
  )
}

function endpoint(from: FlowNodeDef, to: FlowNodeDef): { x: number; y: number } {
  const fw = from.variant === 'service' || from.variant === 'external' ? SVC_W : NODE_W
  const fh = from.variant === 'service' || from.variant === 'external' ? SVC_H : NODE_H
  const tw = to.variant === 'service' || to.variant === 'external' ? SVC_W : NODE_W
  const th = to.variant === 'service' || to.variant === 'external' ? SVC_H : NODE_H
  const fromCx = from.x + fw / 2
  const fromCy = from.y + fh / 2
  const toCx = to.x + tw / 2
  const toCy = to.y + th / 2
  const dx = toCx - fromCx
  const dy = toCy - fromCy
  // decide which side of `from` to leave from based on direction
  let x = fromCx
  let y = fromCy
  if (Math.abs(dx) > Math.abs(dy)) {
    x = dx > 0 ? from.x + fw : from.x
    y = fromCy
  } else {
    x = fromCx
    y = dy > 0 ? from.y + fh : from.y
  }
  return { x, y }
}

function FlowNode({
  def,
  status,
  ca,
}: {
  def: FlowNodeDef
  status: 'done' | 'active' | 'pending' | 'failed' | 'idle'
  ca: string
}) {
  const w = def.variant === 'service' || def.variant === 'external' ? SVC_W : NODE_W
  const h = def.variant === 'service' || def.variant === 'external' ? SVC_H : NODE_H
  const fill =
    status === 'active'
      ? '#1E1814'
      : status === 'done'
        ? '#15201A'
        : status === 'failed'
          ? '#251517'
          : '#1F1E1D'
  const stroke =
    status === 'active'
      ? '#D97757'
      : status === 'done'
        ? '#6FAE6C'
        : status === 'failed'
          ? '#D06464'
          : '#3F3E3C'
  const titleColor =
    status === 'active'
      ? '#E9987B'
      : status === 'done'
        ? '#9ED39B'
        : status === 'failed'
          ? '#E69696'
          : '#A8A59A'
  const subColor =
    status === 'active'
      ? '#BEB8AC'
      : status === 'done'
        ? '#8FA090'
        : '#77756F'
  const title = def.key === 'CA' ? ca : def.title

  // Variant styling
  const isService = def.variant === 'service' || def.variant === 'external'
  const isAgent = def.variant === 'agent'

  return (
    <g>
      {status === 'active' && (
        <rect
          x={def.x - 4}
          y={def.y - 4}
          width={w + 8}
          height={h + 8}
          rx={10}
          fill="none"
          stroke="#D97757"
          strokeWidth="1"
          opacity="0.3"
        >
          <animate
            attributeName="opacity"
            values="0.2;0.6;0.2"
            dur="1.4s"
            repeatCount="indefinite"
          />
        </rect>
      )}
      <rect
        x={def.x}
        y={def.y}
        width={w}
        height={h}
        rx={isAgent ? 22 : 8}
        fill={fill}
        stroke={stroke}
        strokeWidth={status === 'active' ? 2 : 1.4}
        strokeDasharray={def.variant === 'external' ? '4 3' : undefined}
      />
      <text
        x={def.x + 12}
        y={def.y + (isService ? 17 : 19)}
        style={{
          fontSize: isService ? 11 : 12,
          fontWeight: 600,
          fontFamily: 'Inter, system-ui, sans-serif',
          fill: titleColor,
        }}
      >
        {title}
      </text>
      <text
        x={def.x + 12}
        y={def.y + (isService ? 31 : 34)}
        style={{
          fontSize: 9,
          fontFamily: 'JetBrains Mono, monospace',
          fill: subColor,
        }}
      >
        {def.sub}
      </text>
      {/* Status dot */}
      <circle
        cx={def.x + w - 11}
        cy={def.y + 14}
        r={3.5}
        fill={
          status === 'active'
            ? '#D97757'
            : status === 'done'
              ? '#6FAE6C'
              : status === 'failed'
                ? '#D06464'
                : '#4D4C49'
        }
      />
      {status === 'active' && (
        <circle
          cx={def.x + w - 11}
          cy={def.y + 14}
          r={3.5}
          fill="#D97757"
        >
          <animate
            attributeName="r"
            values="4;10;4"
            dur="1.4s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.7;0;0.7"
            dur="1.4s"
            repeatCount="indefinite"
          />
        </circle>
      )}
    </g>
  )
}

// Legend pill
export function FlowchartLegend({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex items-center gap-4 text-[10px] font-semibold tracking-widest uppercase text-text-muted',
        className,
      )}
    >
      <span className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-status-active" />
        Done
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
        Active
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-text-dim" />
        Pending
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-status-danger" />
        Failed
      </span>
    </div>
  )
}
