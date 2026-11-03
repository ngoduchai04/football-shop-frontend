import { useEffect, useState } from "react";

const SESSION_KEY = "football-vintage-home-intro-seen";
const INTRO_DURATION = 2800;
const EXIT_START = 2250;

function shouldShowIntro() {
  if (typeof window === "undefined") return false;

  try {
    return window.sessionStorage.getItem(SESSION_KEY) !== "1";
  } catch {
    // If storage is blocked, the intro still works for this mount.
    return true;
  }
}

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Storage may be unavailable in private/restricted browsing.
  }
}

/** Only wrap the '/' route. No changes to Home's existing features. */
export default function IntroSplash({ children }) {
  const [visible, setVisible] = useState(shouldShowIntro);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;

    markIntroSeen();

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      setVisible(false);
      return;
    }

    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const exitTimer = window.setTimeout(() => setExiting(true), EXIT_START);
    const finishTimer = window.setTimeout(() => setVisible(false), INTRO_DURATION);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
      document.body.style.overflow = oldOverflow;
    };
  }, [visible]);

  return (
    <>
      {children}

      {visible && (
        <div
          className={`fv-intro-screen${exiting ? " fv-intro-exiting" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="Giới thiệu thương hiệu Football Vintage"
        >
          <div className="fv-intro-stripe" aria-hidden="true" />

          <div className="fv-intro-content">
            <div className="fv-intro-emblem" aria-hidden="true">
              <svg
                className="fv-intro-ring"
                viewBox="0 0 120 120"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="60" cy="60" r="55" stroke="currentColor" strokeWidth="2" />
              </svg>
              <span className="fv-intro-monogram">FV</span>
            </div>

            <p className="fv-intro-eyebrow">HERITAGE SPORTSWEAR / EST. 2026</p>

            <h1 className="fv-intro-wordmark">
              <span className="fv-intro-word">FOOTBALL</span>{" "}
              <span className="fv-intro-word fv-intro-vintage">VINTAGE</span>
            </h1>

            <div className="fv-intro-rule" aria-hidden="true" />
            <p className="fv-intro-tagline">BEYOND THE PITCH. BEYOND THE GAME.</p>
          </div>

          <button
            className="fv-intro-skip"
            type="button"
            onClick={() => setVisible(false)}
          >
            Bỏ qua <span aria-hidden="true">↗</span>
          </button>

          <style>{`
            .fv-intro-screen {
              position: fixed;
              inset: 0;
              z-index: 9999;
              display: flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
              background: #f7f4ed;
              color: #1c1b19;
              opacity: 1;
              transition: opacity 550ms ease, visibility 550ms ease;
              font-family: Arial, "Segoe UI", sans-serif;
            }
            .fv-intro-exiting { opacity: 0; visibility: hidden; pointer-events: none; }
            .fv-intro-stripe {
              position: absolute; top: 0; left: 0; right: 0; height: 5px;
              background: linear-gradient(90deg, #792f3b 0 40%, #d9d0c0 40% 70%, #465743 70%);
            }
            .fv-intro-content {
              display: flex; flex-direction: column; align-items: center;
              max-width: 100%; padding: 24px; text-align: center;
            }
            .fv-intro-emblem {
              position: relative; display: grid; place-items: center;
              width: 116px; height: 116px; color: #792f3b;
            }
            .fv-intro-ring {
              position: absolute; width: 100%; height: 100%;
              transform: rotate(-90deg);
            }
            .fv-intro-ring circle {
              stroke-dasharray: 346;
              stroke-dashoffset: 346;
              animation: fv-intro-draw 850ms cubic-bezier(.28,.8,.2,1) forwards;
            }
            .fv-intro-monogram {
              font-size: 38px; font-weight: 800; letter-spacing: .07em;
              opacity: 0; transform: scale(.78);
              animation: fv-intro-logo 600ms 280ms ease-out forwards;
            }
            .fv-intro-eyebrow {
              margin: 25px 0 14px;
              color: #792f3b; font-size: 10px; font-weight: 800;
              letter-spacing: .23em;
              opacity: 0;
              animation: fv-intro-rise 600ms 840ms ease-out forwards;
            }
            .fv-intro-wordmark {
              margin: 0; font-size: clamp(26px, 5vw, 62px);
              line-height: 1.1; letter-spacing: .075em; font-weight: 900;
              white-space: normal;
            }
            .fv-intro-word {
              display: inline-block; opacity: 0; transform: translateY(24px);
              animation: fv-intro-rise 700ms 1040ms cubic-bezier(.2,.7,.2,1) forwards;
            }
            .fv-intro-vintage {
              color: #792f3b;
              animation-delay: 1210ms;
            }
            .fv-intro-rule {
              width: 0; height: 2px; background: #792f3b; margin-top: 26px;
              animation: fv-intro-line 550ms 1480ms ease-out forwards;
            }
            .fv-intro-tagline {
              margin-top: 15px; font-size: 10px; letter-spacing: .19em;
              color: #68635c; font-weight: 700;
              opacity: 0;
              animation: fv-intro-rise 600ms 1600ms ease-out forwards;
            }
            .fv-intro-skip {
              position: absolute; right: 26px; bottom: 25px;
              border: 1px solid #d9d0c0; background: transparent;
              color: #792f3b; padding: 10px 14px; cursor: pointer;
              font-size: 12px; font-weight: 700;
            }
            .fv-intro-skip:hover, .fv-intro-skip:focus-visible {
              border-color: #792f3b; outline-offset: 3px;
            }
            @keyframes fv-intro-draw { to { stroke-dashoffset: 0; } }
            @keyframes fv-intro-logo { to { opacity: 1; transform: scale(1); } }
            @keyframes fv-intro-rise { to { opacity: 1; transform: translateY(0); } }
            @keyframes fv-intro-line { to { width: 70px; } }
            @media (max-width: 540px) {
              .fv-intro-wordmark { font-size: clamp(22px, 7vw, 34px); letter-spacing: .025em; }
              .fv-intro-eyebrow { letter-spacing: .13em; font-size: 9px; }
              .fv-intro-tagline { font-size: 9px; letter-spacing: .09em; }
            }
            @media (prefers-reduced-motion: reduce) {
              .fv-intro-screen *, .fv-intro-screen { animation: none !important; transition: none !important; }
            }
          `}</style>
        </div>
      )}
    </>
  );
}
