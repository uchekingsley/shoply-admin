import * as Sentry from '@sentry/react';

const SENTRY_DSN = (import.meta.env.VITE_SENTRY_DSN as string | undefined)?.trim();

let initialized = false;

export function initSentry(): void {
  if (initialized || !SENTRY_DSN) return;
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,
  });
  initialized = true;
}

export function captureError(error: unknown, context?: Record<string, unknown>): void {
  if (!initialized) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
}
