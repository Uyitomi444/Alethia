import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const stripQuery = (url?: string) => (url ? url.split("?")[0] : url);
const redact = (s?: string) => (s ? s.replace(EMAIL, "[email]") : s);

/**
 * Remove personal and clinical data before anything leaves for Sentry:
 * no request bodies (answers, PINs, passwords), no cookies/headers, no query strings,
 * no user identity, and no email addresses in messages.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.query_string;
    event.request.url = stripQuery(event.request.url);
  }
  delete event.user;
  delete event.extra;
  if (event.contexts) delete event.contexts.state;
  event.message = redact(event.message);
  for (const ex of event.exception?.values ?? []) ex.value = redact(ex.value);
  return event;
}

export function scrubBreadcrumb(crumb: Breadcrumb): Breadcrumb | null {
  // Console output can contain anything; drop it.
  if (crumb.category === "console") return null;
  if (crumb.data) {
    if (typeof crumb.data.url === "string") crumb.data.url = stripQuery(crumb.data.url);
    if (typeof crumb.data.to === "string") crumb.data.to = stripQuery(crumb.data.to);
    if (typeof crumb.data.from === "string") crumb.data.from = stripQuery(crumb.data.from);
    delete crumb.data.body;
  }
  crumb.message = redact(crumb.message);
  return crumb;
}

export const sentryBaseOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
  sendDefaultPii: false,
  tracesSampleRate: 0, // errors only (free plan); no performance tracing
  beforeSend: scrubEvent,
  beforeBreadcrumb: scrubBreadcrumb,
};
