import { getBrandConfig } from "@/lib/brand";

export interface SendEmailResult {
  sent: boolean;
  reason?: string;
}

export interface EmailConfigStatus {
  configured: boolean;
  fromEmail: string;
  missingEnvVars: string[];
}

export interface EmailStatusSummary {
  badgeLabel: "Configured" | "Action Needed" | "Not Configured";
  warningMessage: string | null;
}

export function getEmailStatusSummary(
  status: EmailConfigStatus
): EmailStatusSummary {
  if (!status.configured) {
    return {
      badgeLabel: "Not Configured",
      warningMessage:
        "Missing RESEND_API_KEY. Order verification and shipping emails are skipped until RESEND_API_KEY and a verified RESEND_FROM_EMAIL are set.",
    };
  }

  if (status.missingEnvVars.includes("RESEND_FROM_EMAIL")) {
    return {
      badgeLabel: "Action Needed",
      warningMessage:
        "Missing RESEND_FROM_EMAIL. Set RESEND_FROM_EMAIL to a verified domain in Resend so emails do not send from the fallback address.",
    };
  }

  return {
    badgeLabel: "Configured",
    warningMessage: null,
  };
}

export function getEmailConfigStatus(
  env: Record<string, string | undefined> = process.env
): EmailConfigStatus {
  const apiKey = env.RESEND_API_KEY?.trim();
  const explicitFrom = env.RESEND_FROM_EMAIL?.trim();
  const brand = getBrandConfig(env);
  const fromEmail = explicitFrom || `${brand.name} <orders@courtlab.ph>`;

  const missingEnvVars: string[] = [];
  if (!apiKey) missingEnvVars.push("RESEND_API_KEY");
  if (!explicitFrom) missingEnvVars.push("RESEND_FROM_EMAIL");

  return {
    configured: Boolean(apiKey),
    fromEmail,
    missingEnvVars,
  };
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn("[email] Skipped sending email: RESEND_API_KEY is not set.", {
      to: params.to,
      subject: params.subject,
    });
    return { sent: false, reason: "RESEND_API_KEY_MISSING" };
  }

  const { fromEmail: from } = getEmailConfigStatus();

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.warn("[email] Resend API returned non-OK status.", {
        status: res.status,
        body,
        to: params.to,
        subject: params.subject,
      });
      return { sent: false, reason: `RESEND_HTTP_${res.status}` };
    }

    return { sent: true };
  } catch (err) {
    console.warn("[email] Failed to reach Resend API.", {
      error: err instanceof Error ? err.message : String(err),
      to: params.to,
      subject: params.subject,
    });
    return { sent: false, reason: "RESEND_NETWORK_ERROR" };
  }
}
