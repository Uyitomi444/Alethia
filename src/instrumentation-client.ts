import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "@/lib/sentryScrub";

// Browser errors. No Session Replay (it would record officers' screens and answers).
Sentry.init({ ...sentryBaseOptions });

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
