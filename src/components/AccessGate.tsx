import { useEffect, useState, type ReactNode } from "react";

type AgeStatus = "unknown" | "adult" | "minor";
type CookieChoice = "necessary" | "all";

const COOKIE_PREFERENCE_KEY = "leda-cookie-preference-v1";

export function AccessGate({ children }: { children: ReactNode }) {
  const [ageStatus, setAgeStatus] = useState<AgeStatus>("unknown");
  const [cookieChoice, setCookieChoice] = useState<CookieChoice | null>(null);
  const [agreementAccepted, setAgreementAccepted] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COOKIE_PREFERENCE_KEY);
      if (saved === "necessary" || saved === "all") setCookieChoice(saved);
    } catch {
      // If browser storage is unavailable, keep the consent prompt visible.
    }
  }, []);

  const saveCookieChoice = (choice: CookieChoice) => {
    setCookieChoice(choice);
    try {
      window.localStorage.setItem(COOKIE_PREFERENCE_KEY, choice);
    } catch {
      // The choice remains in memory for this page session.
    }
  };

  if (ageStatus === "minor") {
    return (
      <main className="access-screen">
        <section className="access-card" aria-labelledby="age-block-title">
          <div className="access-eyebrow">LEDA VOICE STUDIO</div>
          <h1 id="age-block-title">Access unavailable</h1>
          <p>
            This service is intended only for adults aged 18 or older. You
            cannot continue if you are under 18.
          </p>
          <p className="access-footnote">
            This age check is an access-control measure and does not by itself
            establish that every use of the Gemini API is permitted.
          </p>
        </section>
      </main>
    );
  }

  if (ageStatus === "unknown") {
    return (
      <main className="access-screen">
        <section className="access-card" aria-labelledby="age-check-title">
          <div className="access-eyebrow">LEDA VOICE STUDIO</div>
          <h1 id="age-check-title">Before you continue</h1>
          <p>Please confirm that you are 18 years of age or older.</p>
          <div className="access-actions">
            <button className="access-primary" onClick={() => setAgeStatus("adult")}>
              Yes, I’m 18 or older
            </button>
            <button className="access-secondary" onClick={() => setAgeStatus("minor")}>
              No, I’m under 18
            </button>
          </div>
          <p className="access-footnote">
            You must be at least 18 to use this application. Your answer is
            held only in this page session.
          </p>
        </section>
      </main>
    );
  }

  if (cookieChoice === null) {
    return (
      <main className="access-screen">
        <section className="access-card" aria-labelledby="cookie-title">
          <div className="access-eyebrow">YOUR PRIVACY</div>
          <h1 id="cookie-title">Your cookie preferences</h1>
          <p>
            This site uses essential browser storage to remember your choice.
            No analytics or advertising cookies are currently loaded by this
            app. If optional advertising or analytics tools are added later,
            they should remain disabled until you allow them.
          </p>
          <div className="access-actions">
            <button className="access-primary" onClick={() => saveCookieChoice("all")}>
              Allow optional cookies
            </button>
            <button className="access-secondary" onClick={() => saveCookieChoice("necessary")}>
              Only necessary
            </button>
          </div>
          <p className="access-footnote">
            Your Gemini API key is never stored in cookies or browser storage.
            This preference stores only your cookie choice.
          </p>
        </section>
      </main>
    );
  }

  if (!agreementAccepted) {
    return (
      <main className="access-screen">
        <section className="access-card access-card-wide" aria-labelledby="agreement-title">
          <div className="access-eyebrow">LEDA VOICE STUDIO · USER AGREEMENT</div>
          <h1 id="agreement-title">A few things before you begin.</h1>
          <p>By continuing, you confirm that you are 18 or older and agree to use this service responsibly.</p>
          <div className="agreement-scroll" tabIndex={0} aria-label="Important service terms">
            <h2>Third-party API and your key</h2>
            <p>You must provide your own Gemini API key. Your key is sent to this application's backend for the request and is then used to call Google. The service operator and hosting provider are part of the trust boundary. Never use a key you do not own or have permission to use.</p>
            <h2>Google terms and eligibility</h2>
            <p>You are responsible for complying with Google's current Gemini API terms, usage policies, regional restrictions, quota and billing requirements. This agreement does not grant permission from Google or override its terms. The current Gemini API Additional Terms describe developer use for professional or business purposes and say the API is not for consumer use. Do not proceed with a deployment or use case unless you have confirmed it is permitted.</p>
            <h2>Content and generated audio</h2>
            <p>You are responsible for the text you submit and how you use generated audio. Do not submit unlawful, infringing, deceptive, harmful, confidential, or sensitive material unless you have confirmed you have the necessary rights and the relevant provider's data terms allow it. Generated audio may be inaccurate; review it before use.</p>
            <h2>Privacy and availability</h2>
            <p>Your text and style instructions are transmitted to Google through this application's backend. The app is designed not to save your Gemini key in browser storage or its own database. The service is provided as-is and may be limited, changed, or unavailable.</p>
          </div>
          <label className="agreement-check">
            <input type="checkbox" checked={agreementAccepted} onChange={(event) => setAgreementAccepted(event.target.checked)} />
            <span>I have read and agree to these terms, understand the BYOK trust boundary, and will comply with the applicable Google terms.</span>
          </label>
          <p className="access-footnote">This is a product-level acknowledgement, not legal advice, age verification, or Google's approval of this application.</p>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
