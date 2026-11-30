import type { Metadata } from "next";
import { Avatar, Shell, Stars } from "@/components/vx/Chrome";
import { StripeLink } from "@/components/StripeTransition";
import { summarise } from "@/lib/engagement";
import { publicReviews, publishedWorks } from "@/lib/public-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Testimonials — What people say about Vigency projects",
  description: "Ratings and comments left by people on projects made by Vigency learners.",
};

export default async function Page() {
  const works = await publishedWorks();
  const reviews = await publicReviews(works, 120);
  const summary = summarise(reviews);

  return (
    <Shell>
      <section className="vx-wrap vx-explore-hero" aria-labelledby="t-title">
        <h1 id="t-title">Testimonials</h1>
        <p className="vx-muted" style={{ marginTop: 12, maxWidth: "56ch" }}>
          Real ratings and comments people left on projects made by Vigency learners.
        </p>

        {reviews.length > 0 ? (
          <>
            <div className="vx-score-band" style={{ marginTop: 28 }}>
              <strong>{summary.average.toFixed(1)}</strong>
              <div>
                <Stars value={summary.average} size={20} />
                <p style={{ marginTop: 6, fontWeight: 600 }}>Average from {summary.count} {summary.count === 1 ? "review" : "reviews"}</p>
              </div>
            </div>
            <ul className="vx-quote-grid" style={{ marginTop: 14 }}>
              {reviews.map((r) => (
                <li key={r.id} className="vx-quote">
                  <Stars value={r.rating} />
                  <blockquote>&ldquo;{r.text}&rdquo;</blockquote>
                  <footer>
                    <Avatar seed={r.name} size="lg" />
                    <span>
                      <strong>{r.name}</strong>
                      <StripeLink href={`/project/${r.workId}`}>On {r.workTitle}</StripeLink>
                    </span>
                  </footer>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="vx-empty">
            <h2>No testimonials yet</h2>
            <p>Open a project, sign in, and be the first to say what you think.</p>
            <StripeLink href="/explore" className="vx-btn vx-btn-yellow">Explore projects</StripeLink>
          </div>
        )}
      </section>
    </Shell>
  );
}
