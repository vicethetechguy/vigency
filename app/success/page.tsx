"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Asterisk, Check, TriangleAlert } from "lucide-react";
import { Logo } from "@/components/ui";

function normalizeWhatsAppNumber(number: string): string {
  let cleaned = number.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("0") && cleaned.length === 11) {
    cleaned = "+234" + cleaned.substring(1);
  }
  return cleaned;
}

async function generateReferralCode(whatsapp: string) {
  const msgBuffer = new TextEncoder().encode(whatsapp);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return hashHex.substring(0, 8).toUpperCase();
}

export default function SuccessPage() {
  const [referralLink, setReferralLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function init() {
      const savedWhatsapp = sessionStorage.getItem("vigency_whatsapp");
      if (savedWhatsapp) {
        const normalized = normalizeWhatsAppNumber(savedWhatsapp);
        const code = await generateReferralCode(normalized);
        setReferralLink(`${window.location.origin}/?ref=${code}`);
      }
    }
    init();
  }, []);

  const handleCopy = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <main className="site solo-page">
      <header className="site-header solo-header">
        <div className="wrap header-bar">
          <Link href="/" className="logo-chip" aria-label="Vigency home">
            <Logo />
          </Link>
          <Link href="/" className="pill pill-line">Back to home</Link>
        </div>
      </header>

      <section className="wrap solo" aria-labelledby="success-title">
        <div className="card-ink solo-intro">
          <span className="solo-check" aria-hidden="true"><Check size={26} strokeWidth={2.5} /></span>
          <span className="tag tag-dark">Payment successful</span>
          <h1 id="success-title">
            Payment <em>successful!</em>
          </h1>
          <p>
            Your Spyda coupon code is on the way! Check your email and WhatsApp for your unique SPYDA-XXXX-XXXX code.
            Redeem it in Spyda to fund your wallet.
          </p>
          <span className="notch" aria-hidden="true">
            <span className="notch-btn"><Asterisk size={20} strokeWidth={2.5} /></span>
          </span>
        </div>

        <div className="solo-side">
          {referralLink && (
            <div className="tile solo-card">
              <span className="skill-n">01</span>
              <h2 style={{ marginTop: 14 }}>Earn free credits</h2>
              <p>
                Share your unique link with 10 friends. When they buy credits, you&rsquo;ll instantly receive a{" "}
                <strong>1,000 credit bonus</strong>!
              </p>
              <div className="copy-field">
                <span>{referralLink}</span>
                <button type="button" onClick={handleCopy} className="btn btn-ink" aria-live="polite">
                  {copied ? "Copied!" : "Copy link"}
                </button>
              </div>
              <p className="warn-note">
                <TriangleAlert size={15} aria-hidden="true" />
                Keep this safe! This is the only time it will be shown.
              </p>
            </div>
          )}

          <div className="solo-card">
            <span className="skill-n">{referralLink ? "02" : "Next"}</span>
            <h2 style={{ marginTop: 14 }}>Open Spyda</h2>
            <p>Join the Spyda community on WhatsApp to get started.</p>
            <Link
              href="https://chat.whatsapp.com/LGvkyQeNYw2AoOI01K1v65?s=cl&p=a&mlu=1"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ink btn-block"
            >
              Go to Spyda <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
