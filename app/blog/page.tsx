import type { Metadata } from "next";
import { Shell } from "@/components/vx/Chrome";
import { StripeLink } from "@/components/StripeTransition";
import { getPublishedPosts } from "@/lib/posts";
import { postImageUrl } from "@/lib/post-media";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blog — AI skills, workflows and stories | Vigency",
  description: "Guides, workflows and stories from Vigency.",
};

const when = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function Page() {
  const posts = await getPublishedPosts().catch(() => []);
  return (
    <Shell>
      <section className="vx-wrap vx-explore-hero" aria-labelledby="blog-title">
        <h1 id="blog-title">Blog</h1>
        <p className="vx-muted" style={{ marginTop: 12, maxWidth: "56ch" }}>Workflows, guides and stories about learning AI skills fast.</p>
        {posts.length ? (
          <ul className="vx-post-grid" style={{ marginTop: 28 }}>
            {posts.map((p) => (
              <li key={p.id}>
                <StripeLink href={`/blog/${p.slug}`} className="vx-post">
                  {p.hasImage && (
                    <div className="vx-post-img">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={postImageUrl(p)} alt="" loading="lazy" />
                    </div>
                  )}
                  <span className="vx-eyebrow">{when(p.createdAt)} · {p.author}</span>
                  <h3>{p.title}</h3>
                  {p.excerpt && <p>{p.excerpt}</p>}
                </StripeLink>
              </li>
            ))}
          </ul>
        ) : (
          <div className="vx-empty">
            <h2>First posts coming soon</h2>
            <p>We&rsquo;re writing up the workflows behind our favourite projects.</p>
            <StripeLink href="/explore" className="vx-btn vx-btn-yellow">Explore projects</StripeLink>
          </div>
        )}
      </section>
    </Shell>
  );
}
