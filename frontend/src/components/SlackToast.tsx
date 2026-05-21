import { useEffect, useState } from 'react'

interface SlackMessage {
  id: string
  channel: string
  bot: string
  text: string
  at: string
}

const CHANNEL_BY_AGENCY: Record<string, string> = {
  MDA: '#mda-it',
  DFA: '#dfa-engineering',
  MDOT: '#mdot-platform',
  ITS: '#its-pki',
  MDE: '#mde-cloud',
  MSMD: '#msmd-security',
  DPS: '#dps-cjis',
  MDHS: '#mdhs-it',
  AOC: '#courts-it',
  MSVB: '#veterans-web',
}

type CertDeliveredDetail = {
  domain?: string
  agency?: string
  trackingId?: string
}

/**
 * A floating Slack-styled toast that appears in the bottom-left when a cert
 * is delivered. Demonstrates the Slack integration is *wired*, not just a card.
 * Listens for the `certflow:cert-delivered` custom event already dispatched
 * by `runProgression` in `mocks/api.ts`.
 */
export function SlackToast() {
  const [messages, setMessages] = useState<SlackMessage[]>([])

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<CertDeliveredDetail>).detail ?? {}
      const agency = detail.agency ?? 'MDA'
      const channel = CHANNEL_BY_AGENCY[agency] ?? '#certflow-alerts'
      const domain = detail.domain ?? 'cert.ms.gov'
      const id = detail.trackingId ?? `t-${Date.now()}`
      const message: SlackMessage = {
        id,
        channel,
        bot: 'CertFlow Bot',
        text: `:white_check_mark: TLS cert delivered for *${domain}* — pipeline complete in ${(8 + Math.random() * 3).toFixed(1)}s · <https://certflow.mda.ms.gov/certificates/${id}|Open in CertFlow>`,
        at: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, message])
      // Auto-dismiss after 6 seconds
      window.setTimeout(() => {
        setMessages((prev) => prev.filter((m) => m.id !== id))
      }, 6000)
    }
    window.addEventListener('certflow:cert-delivered', handler)
    return () => window.removeEventListener('certflow:cert-delivered', handler)
  }, [])

  if (messages.length === 0) return null

  return (
    <div className="fixed bottom-4 left-4 z-[55] flex flex-col gap-2 pointer-events-none">
      {messages.map((m) => (
        <SlackToastCard key={m.id} message={m} />
      ))}
    </div>
  )
}

function SlackToastCard({ message }: { message: SlackMessage }) {
  return (
    <div
      className="bg-white text-[#1d1c1d] rounded-lg shadow-2xl border border-black/10 w-[340px] overflow-hidden animate-slack-toast-in"
      style={{ fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif' }}
    >
      {/* Slack header bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#4A154B]">
        <div className="flex items-center gap-1.5">
          <SlackLogo />
          <span className="text-[11px] font-bold text-white tracking-tight">
            Slack
          </span>
          <span className="text-[10px] text-white/70 ml-1">
            msstate.slack.com
          </span>
        </div>
        <span className="text-[10px] text-white/60 font-mono">just now</span>
      </div>
      {/* Message */}
      <div className="px-3 py-2.5">
        <div className="flex items-baseline gap-2 mb-0.5">
          <span className="text-[11px] font-mono text-[#616061]">
            {message.channel}
          </span>
        </div>
        <div className="flex items-start gap-2">
          <div className="w-7 h-7 rounded bg-[#36C5F0] flex items-center justify-center text-white text-[11px] font-bold shrink-0">
            CF
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[12px] font-bold text-[#1d1c1d]">
                {message.bot}
              </span>
              <span className="text-[10px] px-1 py-0.5 rounded bg-[#e8e8e8] text-[#616061] font-bold uppercase tracking-wider">
                APP
              </span>
            </div>
            <div
              className="text-[12px] text-[#1d1c1d] mt-0.5 leading-snug"
              dangerouslySetInnerHTML={{ __html: renderSlackText(message.text) }}
            />
          </div>
        </div>
      </div>

      <style>
        {`
          @keyframes slack-toast-in {
            0% {
              opacity: 0;
              transform: translateX(-12px) scale(0.96);
            }
            100% {
              opacity: 1;
              transform: translateX(0) scale(1);
            }
          }
          .animate-slack-toast-in {
            animation: slack-toast-in 320ms cubic-bezier(0.16, 1, 0.3, 1);
          }
        `}
      </style>
    </div>
  )
}

function SlackLogo() {
  return (
    <svg
      viewBox="0 0 54 54"
      className="w-3.5 h-3.5"
      fill="white"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M19.71 34.5a5.39 5.39 0 0 1-5.4 5.4 5.39 5.39 0 0 1-5.4-5.4 5.39 5.39 0 0 1 5.4-5.4h5.4zM22.43 34.5a5.39 5.39 0 0 1 5.4-5.4 5.39 5.39 0 0 1 5.4 5.4v13.5a5.39 5.39 0 0 1-5.4 5.4 5.39 5.39 0 0 1-5.4-5.4z" />
      <path d="M27.83 12.81a5.39 5.39 0 0 1-5.4-5.4A5.39 5.39 0 0 1 27.83 2a5.39 5.39 0 0 1 5.4 5.4v5.4zM27.83 15.57a5.39 5.39 0 0 1 5.4 5.4 5.39 5.39 0 0 1-5.4 5.4H14.31a5.39 5.39 0 0 1-5.4-5.4 5.39 5.39 0 0 1 5.4-5.4z" />
      <path d="M49.5 20.97a5.39 5.39 0 0 1 5.4-5.4 5.39 5.39 0 0 1 5.4 5.4 5.39 5.39 0 0 1-5.4 5.4h-5.4zM46.78 20.97a5.39 5.39 0 0 1-5.4 5.4 5.39 5.39 0 0 1-5.4-5.4V7.4A5.39 5.39 0 0 1 41.38 2a5.39 5.39 0 0 1 5.4 5.4z" />
      <path d="M41.38 42.61a5.39 5.39 0 0 1 5.4 5.4 5.39 5.39 0 0 1-5.4 5.4 5.39 5.39 0 0 1-5.4-5.4v-5.4zM41.38 39.9a5.39 5.39 0 0 1-5.4-5.4 5.39 5.39 0 0 1 5.4-5.4h13.52a5.39 5.39 0 0 1 5.4 5.4 5.39 5.39 0 0 1-5.4 5.4z" />
    </svg>
  )
}

function renderSlackText(input: string): string {
  // Tiny Slack-like formatter: *bold*, :emoji:, <url|label>
  let s = input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  // Restore <url|label>
  s = s.replace(
    /&lt;([^|&]+)\|([^&]+)&gt;/g,
    '<a href="$1" class="text-[#1264a3] hover:underline">$2</a>',
  )
  s = s.replace(
    /\*([^*]+)\*/g,
    '<strong style="font-weight:700">$1</strong>',
  )
  s = s.replace(/:white_check_mark:/g, '✅')
  return s
}
