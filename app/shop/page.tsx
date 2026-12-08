import type { Metadata } from "next";
import { Shell } from "@/components/vx/Chrome";
import { StripeLink } from "@/components/StripeTransition";

export const metadata: Metadata = {
  title: "Shop | Vigency",
  description: "Prompt systems, templates and tools from Vigency.",
};

export default function Page() {
  return (
    <Shell>
      <section className="vx-wrap vx-explore-hero" aria-labelledby="shop-title">
        <h1 id="shop-title">Shop</h1>
        <p className="vx-muted" style={{ marginTop: 12, maxWidth: "56ch" }}>
          Ready-made prompt systems, templates and tools from the Vigency team.
        </p>
        <div className="vx-empty">
          <h2>The shop opens soon</h2>
          <p>We&rsquo;re packaging the prompt systems and templates behind our best projects. In the meantime, a course teaches you the full workflow.</p>
          <StripeLink href="/courses" className="vx-btn vx-btn-yellow">See courses</StripeLink>
        </div>
      </section>
    </Shell>
  );
}
