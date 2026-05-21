import type { PageContext } from '../types'
import { SEED_CERTS } from './seed'

function classify(prompt: string): 'inventory' | 'autofill' | 'error' | 'generic' {
  const p = prompt.toLowerCase()
  if (/expir|renew|inventor|which cert|list|month|days/.test(p)) return 'inventory'
  if (/autofill|csr field|fill.+csr|generate.*fields|fields for/.test(p)) return 'autofill'
  if (/error|fail|broken|won.?t|cannot|traceback|openssl|iis error|13\d{2}:/.test(p)) return 'error'
  return 'generic'
}

const expiringSoon = SEED_CERTS.filter((c) => c.status === 'EXPIRING_SOON')
const pending = SEED_CERTS.filter((c) => c.status === 'PENDING_CA')
const expired = SEED_CERTS.filter((c) => c.status === 'EXPIRED')

export function mockAssistantResponse(
  prompt: string,
  context: PageContext | null,
): string {
  const kind = classify(prompt)

  if (kind === 'inventory') {
    const lines = [
      `There are **${expiringSoon.length} certificates expiring within the next 30 days** across the MS agency inventory:`,
      '',
      ...expiringSoon.map(
        (c) =>
          `- \`${c.domain}\` (${c.agency}) — ${Math.round((new Date(c.expiresAt!).getTime() - new Date('2026-04-19').getTime()) / 86400000)} days left`,
      ),
      '',
      `${pending.length > 0 ? `${pending.length} request is currently **PENDING CA** (${pending[0].domain}). ` : ''}${expired.length > 0 ? `${expired.length} certificate has already **expired** and needs immediate attention (${expired[0].domain}).` : ''}`,
      '',
      'No action is needed on certificates routed through the F5 reverse proxy — `dehydrated` handles those automatically.',
    ]
    return lines.join('\n')
  }

  if (kind === 'autofill') {
    const domain = context?.domain ?? 'portal.dfa.ms.gov'
    const agencyCode = context?.agency ?? 'DFA'
    return [
      `Recommended CSR subject fields for \`${domain}\`:`,
      '',
      '```',
      `CN = ${domain}`,
      `O  = State of Mississippi`,
      `OU = ${agencyCode} Information Technology`,
      `L  = Jackson`,
      `ST = Mississippi`,
      `C  = US`,
      '```',
      '',
      'Key algorithm: RSA 2048. Signature: SHA-256. These match the ITS-standard subject template used for internal non-public certificates.',
    ].join('\n')
  }

  if (kind === 'error') {
    return [
      'Looking at the error you pasted — this is almost always caused by **CSR/key mismatch** when completing the certificate request.',
      '',
      '**What happened**: IIS stores the private key in a temporary container keyed by the CSR. If the CSR was generated on a different server than where you are attempting to complete the request, IIS cannot find the matching private key and fails the import.',
      '',
      '**How to fix**:',
      '1. Complete the certificate request on the **same server** where the CSR was originally generated.',
      '2. If the original server is unavailable, request a re-issuance from the CA using a new CSR generated on the current server.',
      '3. Avoid using *Complete Certificate Request* across servers — instead, export the finished cert as `.PFX` and import it on each additional server.',
      '',
      'CertFlow handles this automatically: the private key is stored server-side at CSR-generation time and bundled into the `.PFX` you download — so it no longer matters which server you install on.',
    ].join('\n')
  }

  return [
    `I can help with certificate lifecycle tasks for Mississippi state agencies. Try asking me:`,
    '',
    '- "Which certificates expire this month?"',
    '- "Autofill CSR fields for portal.dfa.ms.gov"',
    '- "Explain this OpenSSL error …"',
    '',
    'I have access to the full CertFlow inventory and can walk agency staff through any part of the request flow in plain English.',
  ].join('\n')
}
