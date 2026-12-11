export interface SendEmailResult {
  sent: boolean;
  reason?: string;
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

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "CourtLab PH <orders@courtlab.ph>";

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
