import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Avatar, Shell } from "@/components/vx/Chrome";
import { StripeLink } from "@/components/StripeTransition";
import { getPostBySlug } from "@/lib/posts";
import { postImageUrl } from "@/lib/post-media";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPostBySlug((await params).slug).catch(() => null);
  return post ? { title: `${post.title} | Vigency Blog`, description: post.excerpt } : { title: "Post not found | Vigency" };
}

/** Blank lines start paragraphs; lines starting with "## " are headings. Rendered as text, never as HTML. */
function Body({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="vx-article-body">
      {blocks.map((b, i) => (b.startsWith("## ") ? <h2 key={i}>{b.slice(3)}</h2> : <p key={i}>{b}</p>))}
    </div>
  );
}

export default async function Page({ params }: Props) {
  const post = await getPostBySlug((await params).slug).catch(() => null);
  if (!post) notFound();
  return (
    <Shell>
      <article className="vx-wrap">
        <div className="vx-article">
          <StripeLink href="/blog" className="vx-chip"><ArrowLeft size={14} aria-hidden="true" /> Blog</StripeLink>
          <h1 style={{ marginTop: 18 }}>{post.title}</h1>
          <div className="vx-owner" style={{ marginTop: 18 }}>
            <Avatar seed={post.author} size="lg" />
            <div>
              <small>{new Date(post.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</small>
              <strong>{post.author}</strong>
            </div>
          </div>
          {post.hasImage && (
            <div className="vx-article-cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={postImageUrl(post)} alt="" />
            </div>
          )}
          {!post.hasImage && <div style={{ height: 26 }} />}
          <Body text={post.body} />
        </div>
      </article>
    </Shell>
  );
}
