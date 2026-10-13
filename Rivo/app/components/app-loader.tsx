"use client";

import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import styles from "./app-loader.module.css";

const loadingMessages = [
  "Preparing your workspace…",
  "Syncing your business profile…",
  "Loading your visibility data…",
  "Almost there…",
];

const minimumLoadingDuration = 3700;
const loadingStatuses = [
  { message: loadingMessages[1], at: 1150 },
  { message: loadingMessages[2], at: 2100 },
  { message: loadingMessages[3], at: 3200 },
];

function waitForWindowLoad(): Promise<void> {
  if (document.readyState === "complete") {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    window.addEventListener("load", () => resolve(), { once: true });
  });
}

async function waitForImages(): Promise<void> {
  const images = Array.from(document.images);

  await Promise.all(
    images.map(async (image) => {
      image.loading = "eager";

      if (!image.complete) {
        await new Promise<void>((resolve) => {
          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        });
      }

      if (typeof image.decode === "function") {
        await image.decode().catch(() => undefined);
      }
    }),
  );
}

type AppLoaderProps = {
  children: ReactNode;
};

export default function AppLoader({ children }: AppLoaderProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
  const [status, setStatus] = useState(loadingMessages[0]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const startedAt = performance.now();
    let cancelled = false;
    const schedule = (callback: () => void, delay: number) => {
      timers.push(setTimeout(callback, delay));
    };

    if (!reducedMotion) {
      loadingStatuses.forEach(({ message, at }) => {
        schedule(() => setStatus(message), at);
      });
    }

    async function revealWhenReady() {
      await waitForWindowLoad();
      await Promise.all([
        document.fonts?.ready ?? Promise.resolve(),
        waitForImages(),
      ]);

      const minimumDuration = reducedMotion ? 250 : minimumLoadingDuration;
      const remaining = Math.max(
        0,
        minimumDuration - (performance.now() - startedAt),
      );
      await new Promise<void>((resolve) => schedule(() => resolve(), remaining));

      if (cancelled) {
        return;
      }

      setIsReady(true);
      setStatus("Your workspace is ready");

      schedule(() => setIsLeaving(true), 350);
      schedule(() => setIsVisible(false), 800);
    }

    void revealWhenReady();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <>
      <div inert={isVisible || undefined}>{children}</div>
      {isVisible && (
        <section
          className={`${styles.screen} ${isLeaving ? styles.leaving : ""}`}
          aria-label="Loading RIVO"
          aria-busy={!isReady}
          style={
            {
              "--loading-duration": `${minimumLoadingDuration}ms`,
            } as CSSProperties
          }
        >
          <div className={styles.backgroundShapes} aria-hidden="true">
            <i className={styles.triangleTop} />
            <i className={styles.triangleBottom} />
            <i className={styles.triangleSide} />
          </div>

          <div className={styles.loader}>
            <svg
              className={styles.mark}
              viewBox="10 6 84 88"
              role="img"
              aria-label="RIVO"
            >
              <path
                className={styles.markBody}
                fillRule="evenodd"
                fill="#4169E1"
                d="M12 8H62L88 34V50L68 70H36V92H12ZM36 28H62L68 34V44L62 50H36Z"
              />
              <path
                className={styles.markFoot}
                fill="#4169E1"
                d="M54 76H78L92 92H68Z"
              />
              <path
                className={styles.markSpark}
                fill="#F5D547"
                d="M72 8H88V24Z"
              />
            </svg>

            <span className={styles.wordmark} aria-hidden="true">
              RIVO
            </span>

            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-label="Loading your workspace"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={isReady ? 100 : undefined}
            >
              <span
                className={`${styles.progressBar} ${isReady ? styles.progressComplete : ""}`}
              />
            </div>

            <p className={styles.status} role="status" aria-live="polite">
              {isReady && (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 12 5 5 10-10" />
                </svg>
              )}
              {status}
            </p>

            <p className={styles.tagline}>Be Seen. Grow Smarter.</p>
          </div>
        </section>
      )}
    </>
  );
}
