import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "@/lib/sentryScrub";

export async function register() {
  // Server (Node.js) and Edge errors share the same scrubbing rules.
  Sentry.init({ ...sentryBaseOptions });
}

export const onRequestError = Sentry.captureRequestError;
