import { Link } from 'react-router-dom'
import { ShieldCheck, FileText, Lock, ExternalLink } from 'lucide-react'
import { Card, CardBody } from '../ui/Card'
import { usePageContext } from '../../hooks/usePageContext'

interface LegalPageProps {
  kind: 'privacy' | 'terms' | 'security'
}

const META = {
  privacy: {
    title: 'Privacy Notice',
    icon: <Lock size={14} className="text-accent" />,
    eyebrow: 'Compliance',
    summary:
      'How CertFlow handles personal information collected from agency staff in the course of operating the certificate platform.',
    badge: 'Per Mississippi Code § 75-24-29 + AWS BAA where applicable',
  },
  terms: {
    title: 'Terms of Service',
    icon: <FileText size={14} className="text-accent" />,
    eyebrow: 'Compliance',
    summary:
      'Acceptable use, agency obligations, and ITS platform terms governing access to CertFlow.',
    badge: 'State of Mississippi · Department of Information Technology Services',
  },
  security: {
    title: 'Security Disclosure',
    icon: <ShieldCheck size={14} className="text-accent" />,
    eyebrow: 'Compliance',
    summary:
      'How to report a vulnerability or suspected security incident affecting CertFlow.',
    badge: 'RFC 9116 · /.well-known/security.txt',
  },
}

export function LegalPage({ kind }: LegalPageProps) {
  usePageContext({ page: `Legal-${kind}` })
  const meta = META[kind]

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-accent/40 bg-accent/5 text-accent">
            {meta.icon}
            {meta.eyebrow}
          </span>
        </div>
        <h1 className="text-2xl font-semibold text-text tracking-tight">
          {meta.title}
        </h1>
        <p className="text-sm text-text-muted mt-1">{meta.summary}</p>
        <div className="mt-2 text-[11px] text-text-dim font-mono">
          {meta.badge}
        </div>
      </div>

      {kind === 'privacy' && <PrivacyContent />}
      {kind === 'terms' && <TermsContent />}
      {kind === 'security' && <SecurityContent />}

      <Card>
        <CardBody className="space-y-2 text-xs text-text-muted">
          <div className="font-semibold text-text">Last updated</div>
          <div className="font-mono">2026-04-28 · Draft pending ITS Office of General Counsel review</div>
          <div className="pt-2 border-t border-border">
            Questions:{' '}
            <a
              className="text-accent hover:underline"
              href="mailto:its.compliance@ms.gov"
            >
              its.compliance@ms.gov
            </a>
          </div>
        </CardBody>
      </Card>

      <div className="flex items-center gap-3 text-[11px] text-text-dim flex-wrap">
        <Link to="/privacy" className="hover:text-accent">Privacy</Link>
        <span>·</span>
        <Link to="/terms" className="hover:text-accent">Terms</Link>
        <span>·</span>
        <Link to="/security" className="hover:text-accent">Security disclosure</Link>
        <span>·</span>
        <a
          href="/.well-known/security.txt"
          className="hover:text-accent inline-flex items-center gap-1"
        >
          security.txt <ExternalLink size={9} />
        </a>
      </div>
    </div>
  )
}

function PrivacyContent() {
  return (
    <Card>
      <CardBody className="space-y-4 text-sm text-text-muted leading-relaxed">
        <Section title="What we collect">
          CertFlow collects and stores: agency staff identifiers (full name, work email), AD/Entra ID
          group claims, certificate request justifications, and audit events tied to actions taken in
          the platform. We do not collect Mississippi citizen personal information. We do not collect
          marketing analytics, advertising identifiers, or third-party tracking data.
        </Section>
        <Section title="Why we collect it">
          To enable role-based access control (Cognito + Entra federation), to enforce per-tenant policy
          (allowed CAs, quotas, approver chains), and to maintain the immutable audit log required by
          the Mississippi State Enterprise Security Policy and applicable federal frameworks
          (NIST 800-53 AU-2, AU-9, AU-11).
        </Section>
        <Section title="How long we keep it">
          Operational records: rolling 7-year retention in S3 Object Lock (compliance mode), aligned
          with the Mississippi State Records Retention Schedule for IT operational records. Personal
          identifiers in audit events are stored alongside the events for the same retention period.
        </Section>
        <Section title="Encryption posture">
          All data at rest is encrypted with KMS-managed keys (FIPS 140-2 Level 2 by default;
          CloudHSM-backed Level 3 available for High-Security tier tenants). Personal information
          encrypted at rest is statutorily exempt from breach notification under Miss. Code Ann.
          § 75-24-29.
        </Section>
        <Section title="Sharing">
          Data is not sold or shared with third parties. Operational telemetry is forwarded to MS-ITS
          Splunk for security monitoring and to ServiceNow for incident management. Both are
          ITS-administered systems, not external vendors handling state data.
        </Section>
        <Section title="Your rights">
          State employees may request a copy of their identifying records or correction of inaccurate
          information by contacting their agency Personnel Officer or the ITS Privacy Liaison.
        </Section>
        <Section title="HIPAA / Medicaid workloads">
          CertFlow operates under an AWS Business Associate Agreement when servicing Mississippi
          Division of Medicaid or Department of Health workloads. HIPAA Security Rule technical
          safeguards (45 CFR § 164.312) apply.
        </Section>
      </CardBody>
    </Card>
  )
}

function TermsContent() {
  return (
    <Card>
      <CardBody className="space-y-4 text-sm text-text-muted leading-relaxed">
        <Section title="Authorized use">
          CertFlow is provided for the use of authorized employees of Mississippi state agencies for
          purposes of issuing, renewing, and managing TLS certificates for state-operated information
          systems. Use by individuals other than authorized agency personnel, or for purposes other
          than legitimate state PKI operations, is prohibited.
        </Section>
        <Section title="Agency obligations">
          Each tenant agency is responsible for: maintaining accurate identity information for its
          staff in Entra ID; ensuring its certificate requests reflect domains the agency lawfully
          operates; reviewing and approving exception cases promptly; and not requesting certificates
          for domains outside its administrative authority.
        </Section>
        <Section title="Platform obligations (ITS)">
          ITS is responsible for: maintaining platform availability per defined SLA; protecting
          private keys per FIPS 140-2 minimum; preserving audit records per the State Records
          Retention Schedule; and providing breach notification when statutorily required.
        </Section>
        <Section title="Acceptable use">
          Users must not attempt to access certificate data outside their authorized tenant scope,
          must not disable or attempt to disable audit logging, must not exfiltrate private keys or
          PFX bundles outside authorized installation paths, and must not use the AI assistant to
          attempt to elicit information about other agencies' workloads.
        </Section>
        <Section title="Termination">
          Access may be revoked by ITS for violations of acceptable use, departure from state
          employment, or operational necessity (e.g., a paused security investigation).
        </Section>
        <Section title="Changes">
          ITS may update these terms with notice via the CertFlow announcements channel. Continued
          use after notice constitutes acceptance of the updated terms.
        </Section>
      </CardBody>
    </Card>
  )
}

function SecurityContent() {
  return (
    <Card>
      <CardBody className="space-y-4 text-sm text-text-muted leading-relaxed">
        <Section title="Reporting a vulnerability">
          If you have identified a security vulnerability in CertFlow, please report it to{' '}
          <a className="text-accent hover:underline" href="mailto:its.security@ms.gov">
            its.security@ms.gov
          </a>{' '}
          with details sufficient to reproduce. PGP encryption is available on request.
        </Section>
        <Section title="What to include">
          Affected URL or feature, reproduction steps, observed behavior versus expected behavior,
          your contact information for follow-up, and (optional) a CVSS estimate.
        </Section>
        <Section title="Our commitment">
          ITS will acknowledge receipt within 2 business days, provide a status update within 7
          calendar days, and remediate confirmed vulnerabilities according to severity (Critical: 7
          days; High: 30 days; Medium: 90 days). We will credit reporters who request credit, where
          possible.
        </Section>
        <Section title="Out of scope">
          Reports involving social engineering of state employees, denial-of-service attacks,
          physical attacks on ITS facilities, or vulnerabilities in third-party services we do not
          control (AWS, GlobalSign, Microsoft Entra). For AWS infrastructure issues, please follow
          AWS's vulnerability reporting process.
        </Section>
        <Section title="Safe harbor">
          ITS commits to not pursue legal action against good-faith security researchers who comply
          with this policy. Researchers who follow these guidelines and act in good faith will be
          treated as authorized testers under Miss. Code Ann. § 97-45-1 et seq.
        </Section>
        <Section title="security.txt">
          A machine-readable version of this disclosure is available at{' '}
          <a className="text-accent hover:underline font-mono" href="/.well-known/security.txt">
            /.well-known/security.txt
          </a>{' '}
          per RFC 9116.
        </Section>
      </CardBody>
    </Card>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-text font-semibold text-sm mb-1.5 tracking-tight">{title}</h3>
      <div>{children}</div>
    </div>
  )
}
