export function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;

  if (!apiKey || !from) {
    throw new Error('RESEND_API_KEY and RESEND_FROM must be configured.');
  }

  return { apiKey, from };
}

export async function sendResend(path, payload, idempotencyKey) {
  const { apiKey } = getResendConfig();
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

  const response = await fetch(`https://api.resend.com${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const responseText = await response.text();
  let result = null;

  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error('Resend returned an invalid response.');
    }
  }

  if (!response.ok) {
    throw new Error(`Resend rejected the email request (${response.status}).`);
  }

  return result;
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
