function respond(res, status, content) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(status).send(content);
}

function readToken(req) {
  const token = req.query?.token;
  return typeof token === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)
    ? token
    : null;
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return respond(res, 405, '<!doctype html><title>Method not allowed</title><p>Method not allowed.</p>');
  }

  const token = readToken(req);
  if (!token) {
    return respond(res, 400, '<!doctype html><title>Invalid link</title><p>This unsubscribe link is invalid.</p>');
  }

  if (req.method === 'GET') {
    return respond(
      res,
      200,
      `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Unsubscribe</title><main><h1>Unsubscribe from The Why Series</h1><p>Confirm to stop receiving publication announcements.</p><form method="post" action="/api/unsubscribe?token=${token}"><button type="submit">Unsubscribe</button></form></main></html>`,
    );
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return respond(res, 503, '<!doctype html><title>Unavailable</title><p>Unsubscribe is temporarily unavailable. Please try again later.</p>');
  }

  try {
    const response = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/why_unsubscribe_newsletter`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_token: token }),
    });

    if (!response.ok) {
      console.error('Newsletter unsubscribe failed:', response.status);
      return respond(res, 502, '<!doctype html><title>Unavailable</title><p>Unsubscribe is temporarily unavailable. Please try again later.</p>');
    }

    return respond(res, 200, '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Unsubscribed</title><main><h1>You are unsubscribed</h1><p>You will no longer receive publication announcements from The Why Series.</p></main></html>');
  } catch (error) {
    console.error('Newsletter unsubscribe failed:', error);
    return respond(res, 502, '<!doctype html><title>Unavailable</title><p>Unsubscribe is temporarily unavailable. Please try again later.</p>');
  }
}
