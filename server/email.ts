import type {SupabaseClient} from '@supabase/supabase-js';

export type EmailNotificationType =
  | 'welcome'
  | 'profile_updated'
  | 'password_changed'
  | 'email_change_requested'
  | 'security_notice'
  | 'service_created';

export type EmailSendResult = {
  sent: boolean;
  status: 'sent' | 'duplicate' | 'skipped_unconfigured' | 'failed';
  messageId?: string;
  error?: string;
};

const SUPPORT_EMAIL = 'poakinosho@gmail.com';
const RESEND_ENDPOINT = 'https://api.resend.com/emails';

function readEmailEnv(name: string): string {
  const val = String(process.env[name] || '').trim();
  if (
    !val ||
    val.startsWith('REPLACE_WITH_') ||
    val.startsWith('SERVER_ONLY_REPLACE_WITH_')
  ) {
    return '';
  }
  return val;
}

export function getEmailConfigStatus() {
  const hasApiKey = Boolean(readEmailEnv('RESEND_API_KEY'));
  const hasFrom = Boolean(readEmailEnv('EMAIL_FROM'));
  return {
    ok: true,
    configured: hasApiKey && hasFrom,
    provider: 'resend',
    hasApiKey,
    hasFrom,
  };
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEmailTimestamp(date: Date): string {
  try {
    return (
      date.toLocaleString('en-GB', {
        timeZone: 'Africa/Lagos',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }) + ' WAT'
    );
  } catch {
    return date.toISOString();
  }
}

function resolveAppUrl(): string {
  const raw = readEmailEnv('APP_URL') || readEmailEnv('VERCEL_PROJECT_PRODUCTION_URL') || '';
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw.replace(/\/+$/, '');
  return `https://${raw.replace(/\/+$/, '')}`;
}

function renderKolevoEmailLayout(params: {
  preheader: string;
  eyebrow: string;
  heading: string;
  greeting: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  securityNote?: string;
}): string {
  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 8px;">
          <tr>
            <td align="center" bgcolor="#2457F5" style="border-radius:8px;">
              <a href="${escapeHtml(params.ctaUrl)}" target="_blank" rel="noopener noreferrer"
                 style="display:inline-block;padding:12px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">
                ${escapeHtml(params.ctaLabel)}
              </a>
            </td>
          </tr>
        </table>`
      : '';

  const securityBlock = params.securityNote
    ? `<div style="margin-top:20px;padding:14px 16px;background-color:#EDF2FF;border:1px solid rgba(36,87,245,0.22);border-radius:8px;font-size:13px;line-height:1.5;color:#1E293B;">
        ${escapeHtml(params.securityNote)}
       </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(params.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F6FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F6FB;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:20px 28px;background:linear-gradient(135deg,#2457F5 0%,#1A43CC 100%);">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-size:19px;font-weight:800;letter-spacing:0.06em;color:#FFFFFF;">KOLEVO</td>
                  <td align="right" style="font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#DBEAFE;">${escapeHtml(params.eyebrow)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 28px 24px;">
              <h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;font-weight:700;color:#0F172A;">${escapeHtml(params.heading)}</h1>
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">${escapeHtml(params.greeting)}</p>
              <div style="font-size:14px;line-height:1.65;color:#334155;">
                ${params.bodyHtml}
              </div>
              ${ctaBlock}
              ${securityBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.55;color:#64748B;">
              <p style="margin:0 0 6px;">Need help? Contact KOLEVO support at <a href="mailto:${SUPPORT_EMAIL}" style="color:#2457F5;text-decoration:none;font-weight:600;">${SUPPORT_EMAIL}</a>.</p>
              <p style="margin:0;">This is an automated account notification from KOLEVO. Please do not reply with your password or private codes.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function isMissingEmailTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as {code?: string; message?: string};
  return (
    e.code === '42P01' ||
    e.code === 'PGRST205' ||
    /email_notifications|does not exist|schema cache/i.test(String(e.message || ''))
  );
}

function isDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as {code?: string; message?: string};
  return e.code === '23505' || /duplicate key|unique constraint/i.test(String(e.message || ''));
}

export async function sendTransactionalEmail(params: {
  supabaseAdmin: SupabaseClient | null;
  userId: string;
  to: string;
  emailType: EmailNotificationType;
  idempotencyKey: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const apiKey = readEmailEnv('RESEND_API_KEY');
  const from = readEmailEnv('EMAIL_FROM');
  const to = String(params.to || '').trim();

  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return {sent: false, status: 'failed', error: 'Invalid recipient email address.'};
  }

  let logId: string | null = null;
  let logAvailable = Boolean(params.supabaseAdmin);

  if (!apiKey || !from) {
    if (params.supabaseAdmin) {
      try {
        await params.supabaseAdmin.from('email_notifications').insert({
          idempotency_key: params.idempotencyKey,
          user_id: params.userId || null,
          email_type: params.emailType,
          status: 'skipped_unconfigured',
          provider: 'resend',
          error_summary: 'RESEND_API_KEY or EMAIL_FROM not configured on server.',
        });
      } catch {
        // Ignore if migration has not run yet
      }
    }
    return {
      sent: false,
      status: 'skipped_unconfigured',
      error: 'Transactional email provider is not configured on the server.',
    };
  }

  // Reserve idempotency slot before calling Resend to prevent duplicate emails
  if (params.supabaseAdmin) {
    try {
      const {data, error} = await params.supabaseAdmin
        .from('email_notifications')
        .insert({
          idempotency_key: params.idempotencyKey,
          user_id: params.userId || null,
          email_type: params.emailType,
          status: 'pending',
          provider: 'resend',
        })
        .select('id')
        .single();

      if (error) {
        if (isDuplicateKeyError(error)) {
          return {sent: false, status: 'duplicate'};
        }
        if (isMissingEmailTableError(error)) {
          logAvailable = false;
        }
      } else if (data && typeof data.id === 'string') {
        logId = data.id;
      }
    } catch {
      logAvailable = false;
    }
  }

  try {
    const resp = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': params.idempotencyKey,
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: SUPPORT_EMAIL,
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    const body = (await resp.json().catch(() => ({}))) as {id?: string; message?: string; name?: string};

    if (!resp.ok) {
      const errSummary = String(body.message || body.name || `HTTP ${resp.status}`).slice(0, 240);
      if (logAvailable && logId && params.supabaseAdmin) {
        try {
          await params.supabaseAdmin
            .from('email_notifications')
            .update({status: 'failed', error_summary: errSummary})
            .eq('id', logId);
        } catch {
          // ignore
        }
      }
      return {sent: false, status: 'failed', error: errSummary};
    }

    const messageId = typeof body.id === 'string' ? body.id : undefined;
    if (logAvailable && logId && params.supabaseAdmin) {
      try {
        await params.supabaseAdmin
          .from('email_notifications')
          .update({
            status: 'sent',
            provider_message_id: messageId || null,
            error_summary: null,
          })
          .eq('id', logId);
      } catch {
        // ignore
      }
    }
    return {sent: true, status: 'sent', messageId};
  } catch (err) {
    const errSummary = err instanceof Error ? err.message.slice(0, 240) : 'Email delivery error';
    if (logAvailable && logId && params.supabaseAdmin) {
      try {
        await params.supabaseAdmin
          .from('email_notifications')
          .update({status: 'failed', error_summary: errSummary})
          .eq('id', logId);
      } catch {
        // ignore
      }
    }
    return {sent: false, status: 'failed', error: errSummary};
  }
}

export function buildWelcomeEmail(params: {fullName: string}): {
  subject: string;
  html: string;
  text: string;
} {
  const name = params.fullName.trim() || 'Student';
  const appUrl = resolveAppUrl();
  const ctaUrl = appUrl ? `${appUrl}/app.html` : undefined;
  const subject = 'Welcome to KOLEVO — Your Academic Workspace Is Ready';
  const html = renderKolevoEmailLayout({
    preheader: 'Complete your academic and placement details to start logging your SIWES journey.',
    eyebrow: 'Welcome',
    heading: 'Welcome to KOLEVO',
    greeting: `Hi ${name},`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Your KOLEVO student account has been created successfully. Everything you need to organise your academic training, logbooks, evidence, diagrams, and reports is now in one workspace.</p>
      <p style="margin:0 0 8px;font-weight:600;color:#0F172A;">Recommended next steps:</p>
      <ol style="margin:0 0 12px;padding-left:20px;color:#334155;">
        <li style="margin-bottom:6px;">Complete your academic profile (institution, department, level, and matriculation ID).</li>
        <li style="margin-bottom:6px;">Add your placement details and actual working days.</li>
        <li>Start recording weekly logbook entries, voice notes, supporting evidence, and technical diagrams.</li>
      </ol>
    `,
    ctaLabel: ctaUrl ? 'Open KOLEVO Workspace' : undefined,
    ctaUrl,
    securityNote: `If you did not create this account, please contact ${SUPPORT_EMAIL} right away so we can secure your email address.`,
  });

  const text = [
    `Hi ${name},`,
    '',
    'Welcome to KOLEVO! Your student account has been created successfully.',
    '',
    'Next steps:',
    '1. Complete your academic profile (institution, department, level, and matriculation ID).',
    '2. Add your placement details and actual working days.',
    '3. Record your weekly logbook entries, voice notes, evidence, and technical diagrams.',
    ctaUrl ? `\nOpen workspace: ${ctaUrl}` : '',
    '',
    `If you did not create this account, contact ${SUPPORT_EMAIL}.`,
  ]
    .filter(Boolean)
    .join('\n');

  return {subject, html, text};
}

export function buildServiceCreatedEmail(params: {fullName: string; serviceLabel: string}): {
  subject: string;
  html: string;
  text: string;
} {
  const name = params.fullName.trim() || 'Student';
  const service = params.serviceLabel.trim() || 'KOLEVO';
  const appUrl = resolveAppUrl();
  const ctaUrl = appUrl ? `${appUrl}/login.html` : undefined;
  const subject = `Your KOLEVO ${service} account is ready`;
  const html = renderKolevoEmailLayout({
    preheader: `Your ${service} service account has been created successfully.`,
    eyebrow: 'Service Created',
    heading: `${service} account created`,
    greeting: `Hi ${name},`,
    bodyHtml: `<p style="margin:0 0 12px;">A separate ${escapeHtml(service)} workspace has been added to your KOLEVO login. Your other service workspaces remain separate.</p><p style="margin:0;">You can sign in with the same verified email address and password to access this workspace.</p>`,
    ctaLabel: ctaUrl ? 'Open KOLEVO' : undefined,
    ctaUrl,
    securityNote: `If you did not create this service account, contact ${SUPPORT_EMAIL}.`,
  });
  const text = [`Hi ${name},`, '', `Your separate ${service} workspace has been created successfully in KOLEVO.`, 'Your other service workspaces remain separate.', ctaUrl ? `Open KOLEVO: ${ctaUrl}` : '', '', `If you did not create this service account, contact ${SUPPORT_EMAIL}.`].filter(Boolean).join('\n');
  return {subject, html, text};
}

export function buildProfileUpdatedEmail(params: {
  fullName: string;
  changedFields: string[];
  updatedAt?: Date;
}): {subject: string; html: string; text: string} {
  const name = params.fullName.trim() || 'Student';
  const when = formatEmailTimestamp(params.updatedAt || new Date());
  const labels = params.changedFields.length ? params.changedFields : ['Profile details'];
  const listHtml = labels
    .map((f) => `<li style="margin-bottom:4px;">${escapeHtml(f)}</li>`)
    .join('');

  const appUrl = resolveAppUrl();
  const ctaUrl = appUrl ? `${appUrl}/app.html` : undefined;
  const subject = 'Your KOLEVO Profile Was Updated';
  const html = renderKolevoEmailLayout({
    preheader: `Your KOLEVO profile was updated on ${when}.`,
    eyebrow: 'Profile Update',
    heading: 'Profile Update Confirmed',
    greeting: `Hi ${name},`,
    bodyHtml: `
      <p style="margin:0 0 12px;">We are confirming that your KOLEVO profile was saved successfully on <strong>${escapeHtml(when)}</strong>.</p>
      <p style="margin:0 0 6px;font-weight:600;color:#0F172A;">Sections updated:</p>
      <ul style="margin:0 0 12px;padding-left:20px;color:#334155;">${listHtml}</ul>
      <p style="margin:0;color:#475569;">For your privacy, this email does not include the full contents of your profile records.</p>
    `,
    ctaLabel: ctaUrl ? 'Review Workspace' : undefined,
    ctaUrl,
    securityNote: `Did not make this change? Change your password immediately and contact ${SUPPORT_EMAIL}.`,
  });

  const text = [
    `Hi ${name},`,
    '',
    `Your KOLEVO profile was updated successfully on ${when}.`,
    `Sections updated: ${labels.join(', ')}.`,
    '',
    `Did not make this change? Change your password immediately and contact ${SUPPORT_EMAIL}.`,
  ].join('\n');

  return {subject, html, text};
}

export function buildSecurityEmail(params: {
  fullName: string;
  event: 'password_changed' | 'email_change_requested';
  updatedAt?: Date;
}): {subject: string; html: string; text: string} {
  const name = params.fullName.trim() || 'Student';
  const when = formatEmailTimestamp(params.updatedAt || new Date());
  const isPassword = params.event === 'password_changed';
  const subject = isPassword
    ? 'Your KOLEVO Password Was Changed'
    : 'Email Address Change Requested on KOLEVO';
  const heading = isPassword ? 'Password Changed' : 'Email Change Requested';
  const detail = isPassword
    ? `Your KOLEVO account password was changed on ${when}. If this was you, no further action is needed.`
    : `A request to change the email address on your KOLEVO account was submitted on ${when}. Confirm the change using the verification email sent to your new address.`;

  const html = renderKolevoEmailLayout({
    preheader: subject,
    eyebrow: 'Security Notice',
    heading,
    greeting: `Hi ${name},`,
    bodyHtml: `<p style="margin:0;">${escapeHtml(detail)}</p>`,
    securityNote: `If you did not authorise this action, secure your account immediately and contact ${SUPPORT_EMAIL}.`,
  });

  const text = [
    `Hi ${name},`,
    '',
    detail,
    '',
    `If you did not authorise this action, contact ${SUPPORT_EMAIL} immediately.`,
  ].join('\n');

  return {subject, html, text};
}
