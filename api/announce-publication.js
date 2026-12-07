import { createHash } from 'node:crypto';
import { escapeHtml, getResendConfig, sendResend } from '../lib/email.js';

const pageSize = 1000;
const batchSize = 100;

function respond(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}

function requiredSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const siteUrl = process.env.PUBLIC_SITE_URL;

  if (!url || !anonKey || !serviceRoleKey || !siteUrl) {
    throw new Error('Supabase and PUBLIC_SITE_URL settings are required.');
  }

  return { url, anonKey, serviceRoleKey, siteUrl: siteUrl.replace(/\/$/, '') };
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    throw new Error('The backend returned an invalid response.');
  }
}

async function serviceRequest(url, serviceRoleKey, options) {
  const response = await fetch(url, {
    ...options,
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      ...(options?.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(`Supabase request failed (${response.status}).`);
  }

  return readJson(response);
}

async function callServiceRpc(url, serviceRoleKey, name, payload) {
  return serviceRequest(`${url}/rest/v1/rpc/${name}`, serviceRoleKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

async function getSubscribers(url, serviceRoleKey) {
  const subscribers = [];

  for (let offset = 0; ; offset += pageSize) {
    const query = new URLSearchParams({
      select: 'email,unsubscribe_token',
      unsubscribed_at: 'is.null',
      order: 'email.asc',
      limit: String(pageSize),
      offset: String(offset),
    });
    const page = await serviceRequest(
      `${url}/rest/v1/why_newsletter_subscribers?${query}`,
      serviceRoleKey,
    );

    if (!Array.isArray(page)) throw new Error('The subscriber list could not be read.');
    subscribers.push(...page);
    if (page.length < pageSize) return subscribers;
  }
}

function publicSiteUrl(rawUrl) {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') {
    throw new Error('PUBLIC_SITE_URL must use HTTPS.');
  }
  return parsed.origin;
}

function emailForSubscriber(publication, subscriber, siteUrl) {
  const publicationUrl = `${siteUrl}/publications/${encodeURIComponent(publication.publication_slug)}`;
  const unsubscribeUrl = `${siteUrl}/api/unsubscribe?token=${encodeURIComponent(subscriber.unsubscribe_token)}`;
  const title = publication.publication_title;
  const summary = publication.publication_summary || 'A new publication is available in the reading room.';

  return {
    from: process.env.RESEND_FROM,
    to: [subscriber.email],
    subject: `New publication: ${title}`,
    text: `${title}\n\n${summary}\n\nRead the publication: ${publicationUrl}\n\nUnsubscribe: ${unsubscribeUrl}`,
    html: `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(summary)}</p><p><a href="${escapeHtml(publicationUrl)}">Read the publication</a></p><p><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe</a></p>`,
    headers: {
      'List-Unsubscribe': `<${unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { error: 'Method not allowed.' });
  }

  const bearer = req.headers.authorization;
  const accessToken = typeof bearer === 'string' && bearer.startsWith('Bearer ')
    ? bearer.slice(7)
    : '';
  const publicationId = typeof req.body?.publicationId === 'string'
    ? req.body.publicationId.trim()
    : '';

  if (!accessToken || !publicationId || publicationId.length > 200) {
    return respond(res, 400, { error: 'A valid admin session and publication ID are required.' });
  }

  let config;
  try {
    config = requiredSupabaseConfig();
    getResendConfig();
  } catch {
    return respond(res, 503, { error: 'Publication email delivery is not configured.' });
  }

  try {
    const authResponse = await fetch(`${config.url}/auth/v1/user`, {
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const user = authResponse.ok ? await readJson(authResponse) : null;
    if (!user?.id) return respond(res, 401, { error: 'Please sign in again.' });

    const adminQuery = new URLSearchParams({ select: 'user_id', user_id: `eq.${user.id}` });
    const adminResponse = await fetch(`${config.url}/rest/v1/why_administrators?${adminQuery}`, {
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const admins = adminResponse.ok ? await readJson(adminResponse) : null;
    if (!Array.isArray(admins) || admins.length === 0) {
      return respond(res, 403, { error: 'Editorial administrator access is required.' });
    }

    const publicationQuery = new URLSearchParams({
      select: 'id,title,slug,subtitle,description',
      id: `eq.${publicationId}`,
      kind: 'eq.publication',
      published: 'eq.true',
    });
    const publications = await serviceRequest(
      `${config.url}/rest/v1/why_entries?${publicationQuery}`,
      config.serviceRoleKey,
    );
    if (!Array.isArray(publications) || publications.length !== 1) {
      return respond(res, 404, { error: 'The published publication could not be found.' });
    }

    const item = publications[0];
    const claim = await callServiceRpc(config.url, config.serviceRoleKey, 'why_claim_publication_announcement', {
      p_publication_id: item.id,
      p_title: item.title,
      p_slug: item.slug,
      p_summary: item.subtitle || item.description || null,
    });
    if (claim !== true) {
      const stateQuery = new URLSearchParams({
        select: 'status',
        publication_id: `eq.${item.id}`,
      });
      const rows = await serviceRequest(
        `${config.url}/rest/v1/why_publication_announcements?${stateQuery}`,
        config.serviceRoleKey,
      );
      const status = Array.isArray(rows) ? rows[0]?.status : undefined;
      return respond(res, status === 'sent' ? 200 : 202, {
        sent: status === 'sent',
        alreadySent: status === 'sent',
        processing: status === 'sending',
      });
    }

    const announcementQuery = new URLSearchParams({
      select: 'publication_title,publication_slug,publication_summary',
      publication_id: `eq.${item.id}`,
    });
    const announcementRows = await serviceRequest(
      `${config.url}/rest/v1/why_publication_announcements?${announcementQuery}`,
      config.serviceRoleKey,
    );
    const announcement = Array.isArray(announcementRows) ? announcementRows[0] : null;
    if (!announcement) throw new Error('The publication announcement could not be loaded.');

    const subscribers = await getSubscribers(config.url, config.serviceRoleKey);
    const siteUrl = publicSiteUrl(config.siteUrl);
    let sentCount = 0;

    try {
      for (let offset = 0, batchNumber = 0; offset < subscribers.length; offset += batchSize, batchNumber += 1) {
        const batch = subscribers
          .slice(offset, offset + batchSize)
          .map(subscriber => emailForSubscriber(announcement, subscriber, siteUrl));
        const idempotencyKey = `why-${createHash('sha256')
          .update(`${item.id}:${batchNumber}`)
          .digest('hex')}`;
        await sendResend('/emails/batch', batch, idempotencyKey);
        sentCount += batch.length;
      }

      await callServiceRpc(config.url, config.serviceRoleKey, 'why_finish_publication_announcement', {
        p_publication_id: item.id,
        p_succeeded: true,
        p_sent_count: sentCount,
        p_error_message: null,
      });
      return respond(res, 200, { sent: true, recipients: sentCount });
    } catch (error) {
      try {
        await callServiceRpc(config.url, config.serviceRoleKey, 'why_finish_publication_announcement', {
          p_publication_id: item.id,
          p_succeeded: false,
          p_sent_count: sentCount,
          p_error_message: error instanceof Error ? error.message : 'Email delivery failed.',
        });
      } catch (statusError) {
        console.error('Could not update newsletter delivery status:', statusError);
      }
      throw error;
    }
  } catch (error) {
    console.error('Publication announcement failed:', error);
    return respond(res, 502, {
      error: 'The publication was saved, but newsletter delivery did not finish. Save the published publication again to retry.',
    });
  }
}
