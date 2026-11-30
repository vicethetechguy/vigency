"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Asterisk,
  BookOpen,
  Clapperboard,
  Code2,
  Menu,
  Minus,
  Palette,
  Plus,
  Workflow,
  X,
} from "lucide-react";
import { Logo } from "./ui";
import { ZeroClubSection } from "./ZeroClubSection";
import { BootcampsSection } from "./BootcampsSection";
import type { Bootcamp } from "@/lib/bootcamps";

const community = "https://chat.whatsapp.com/FE1MVRwyBZf2zyQucuEkf1";
const external = { target: "_blank", rel: "noopener noreferrer" } as const;
const year = new Date().getFullYear();

const navLinks = [
  ["Skills", "skills"],
  ["Bootcamps", "bootcamps"],
  ["How it works", "how-it-works"],
  ["Zero Club", "zero-club"],
  ["FAQs", "faq"],
] as const;

type Tone = "pink" | "plum" | "gray" | "ink";

const skills: { n: string; title: string; icon: typeof Palette; items: string[]; tone: Tone; text: string }[] = [
  {
    n: "01",
    title: "Graphics",
    icon: Palette,
    items: ["Graphic design", "Motion design", "Web design"],
    tone: "pink",
    text: "Flyers, brand kits, animated posts and full web layouts from a single prompt system.",
  },
  {
    n: "02",
    title: "Video",
    icon: Clapperboard,
    items: ["AI video creation", "Video editing"],
    tone: "gray",
    text: "Generate scenes, voice and b-roll with AI, then cut them into ads and reels that hold attention.",
  },
  {
    n: "03",
    title: "Ebooks",
    icon: BookOpen,
    items: ["Ebook creation"],
    tone: "gray",
    text: "Research, write, design and package an ebook that's ready to sell or give away.",
  },
  {
    n: "04",
    title: "Automation",
    icon: Workflow,
    items: ["AI agents", "Workflow automation"],
    tone: "ink",
    text: "Connect your apps and let AI handle the repetitive work: replies, reports, follow-ups.",
  },
  {
    n: "05",
    title: "Development",
    icon: Code2,
    items: ["Websites", "Web apps", "Dapps", "Mobile apps"],
    tone: "plum",
    text: "Describe what you want, then build, test and ship real products with AI as your pair programmer.",
  },
];

const compressed = [
  { what: "Brand identity and motion pack", tone: "pink" as Tone },
  { what: "AI video ad, edited and ready to post", tone: "plum" as Tone },
  { what: "A working web app, live on a link", tone: "gray" as Tone },
];

const steps: { n: string; title: string; text: string; tone: Tone }[] = [
  { n: "01", title: "Pick one skill", text: "Choose a bootcamp: Graphics, Video, Ebooks, Automation or Development.", tone: "gray" },
  { n: "02", title: "Learn the AI workflow live", text: "Short, focused classes on Zero Club. You copy the exact workflow as it's shown.", tone: "pink" },
  { n: "03", title: "Ship a real project", text: "Finish with work you can post, sell or hand to a client, in under two days.", tone: "plum" },
];

const audience = [
  ["Students", "Pick up a paid skill alongside your course, without giving up a whole semester."],
  ["Graduates", "Show employers work, not just a certificate. Build a portfolio in a weekend."],
  ["Freelancers and creators", "Take on more clients and deliver faster with AI doing the heavy lifting."],
  ["Business owners", "Make your own graphics, videos and website instead of waiting on an agency."],
];

const questions = [
  ["Do I need any experience?", "No. Every bootcamp starts from zero and shows you the AI workflow step by step, so you can follow along even if you've never designed, edited or coded before."],
  ["Can I really learn a skill in under two days?", "You learn one focused AI workflow per bootcamp and use it to finish a real project. The goal isn't to memorise theory; it's to produce the kind of output a professional would take weeks to make, in a fraction of the time."],
  ["Which skills can I learn?", "Graphics (graphic, motion and web design), Video (AI video creation and editing), Ebooks (ebook creation), Automation, and Development (websites, web apps, dapps and mobile apps)."],
  ["What do I need to take part?", "A laptop or smartphone and a stable internet connection. The tools for each bootcamp are shared before the first class, and most have a free plan."],
  ["Where do classes happen and what does it cost?", "All classes run live on Zero Club. Each bootcamp shows its price and dates above; register from the bootcamp card to secure your place."],
];

/** Gentle fade-in for blocks marked data-reveal. Skipped when reduced motion is on. */
function useScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }),
      { rootMargin: "0px 0px -10% 0px" }
    );
    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add("reveal");
      observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);
}

function Notch({ href, label }: { href: string; label: string }) {
  return (
    <span className="notch">
      <a href={href} className="notch-btn" aria-label={label}>
        <ArrowDown size={20} aria-hidden="true" />
      </a>
    </span>
  );
}

function Spark({ className = "" }: { className?: string }) {
  return (
    <span className={`spark ${className}`} aria-hidden="true">
      <Asterisk size={18} strokeWidth={2.5} />
    </span>
  );
}

export function LandingPage({ bootcamps = [] }: { bootcamps?: Bootcamp[] }) {
  useScrollReveal();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <main className="site" id="top">
      {/* ---------- Header ---------- */}
      <header className={`site-header${menuOpen ? " is-open" : ""}`}>
        <div className="wrap header-bar">
          <a href="#top" className="logo-chip" aria-label="Vigency home">
            <Logo />
          </a>
          <nav className="header-nav" aria-label="Main">
            {navLinks.map(([label, id]) => (
              <a key={id} href={`#${id}`}>{label}</a>
            ))}
          </nav>
          <div className="header-actions">
            <a href="#bootcamps" className="pill pill-line">AI bootcamps</a>
            <a href={community} {...external} className="pill pill-ink">Join community</a>
          </div>
          <button
            type="button"
            className="menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        <div id="mobile-menu" className="mobile-menu" hidden={!menuOpen}>
          <nav className="wrap" aria-label="Mobile">
            {navLinks.map(([label, id]) => (
              <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)}>{label}</a>
            ))}
            <a href={community} {...external} className="btn btn-ink btn-block" onClick={() => setMenuOpen(false)}>
              Join community <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </nav>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="wrap hero" aria-labelledby="hero-title">
        <div className="hero-main card-ink">
          <span className="tag tag-dark">AI skills bootcamp &middot; {year}</span>
          <h1 id="hero-title">
            Do in <em>2&nbsp;days</em> what top pros take 3&nbsp;months to do.
          </h1>
          <p className="hero-lead">
            Vigency teaches you the AI workflows behind professional design, video, ebooks, automation and
            software, so you can produce the same work in a fraction of the time.
          </p>
          <div className="hero-actions">
            <a href="#bootcamps" className="btn btn-pink">See bootcamps</a>
            <a href="#skills" className="btn btn-ghost-dark">Explore the skills</a>
          </div>
          <Notch href="#skills" label="Scroll to skills" />
        </div>

        <div className="hero-gallery" aria-label="Examples of graphics made with AI workflows">
          {["showcase-gexipay", "showcase-meltverse", "showcase-taste"].map((name, i) => (
            <div key={name} className={`gallery-tile g-${i + 1}`}>
              <Image
                src={`/assets/${name}.png`}
                alt=""
                fill
                priority
                sizes="(max-width: 900px) 33vw, 14vw"
                className="cover"
              />
            </div>
          ))}
          <a href="#skills" className="gallery-pill">
            Made with AI <span aria-hidden="true" />
          </a>
        </div>

        <div className="hero-row">
          <article className="tile tile-pink hero-pitch">
            <h2>Learn the skills top professionals use, powered by AI</h2>
            <p>One skill, one workflow, one finished project. No months of tutorials.</p>
          </article>
          <article className="tile tile-gray hero-stat">
            <strong>&lt;2 days</strong>
            <span>instead of 1&ndash;3 months</span>
          </article>
          <article className="tile tile-plum hero-tracks">
            <h2>5 skill tracks</h2>
            <p>Graphics, Video, Ebooks, Automation and Development.</p>
          </article>
        </div>
      </section>

      {/* ---------- Skills ---------- */}
      <section className="section wrap skills" id="skills" aria-labelledby="skills-title">
        <ul className="skill-grid" data-reveal>
          {skills.map((s) => (
            <li key={s.n} className={`tile tile-${s.tone} skill`}>
              <div className="skill-top">
                <span className="skill-n">{s.n}</span>
                <s.icon size={20} aria-hidden="true" />
              </div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <ul className="chips" aria-label={`${s.title} skills`}>
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
          <li className="skill-spark">
            <Spark />
          </li>
        </ul>
        <div className="split-head">
          <h2 id="skills-title">Five AI skills.<br />Pick one, or all five.</h2>
          <p>
            Each track teaches the exact AI workflow professionals use to deliver client work, and each bootcamp
            ends with something real you made.
          </p>
        </div>
      </section>

      {/* ---------- Months to days ---------- */}
      <section className="section wrap compress" aria-labelledby="compress-title">
        <div className="compress-copy">
          <h2 id="compress-title">Months of work, compressed</h2>
          <p className="compress-sub">The same output. A fraction of the time.</p>
          <p className="small-print">
            A professional typically spends 1&ndash;3 months learning and producing work like this. With the right AI
            workflow, you can get there in under two days.
          </p>
        </div>
        <div className="compress-side">
          <div className="compress-banner">
            <Image src="/assets/design-collage.png" alt="" fill sizes="(max-width: 900px) 100vw, 50vw" className="cover" />
            <span className="badge-round">AI<br />&times; you</span>
          </div>
          <ul className="bars" data-reveal>
            {compressed.map((row, i) => (
              <li key={row.what} className={`bar tile-${row.tone}`} style={{ ["--w" as string]: `${100 - i * 8}%` }}>
                <div>
                  <strong>{row.what}</strong>
                  <span>Usually 1&ndash;3 months</span>
                </div>
                <b>&lt; 2 days</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <BootcampsSection bootcamps={bootcamps} communityUrl={community} />

      {/* ---------- How it works ---------- */}
      <section className="section wrap how" id="how-it-works" aria-labelledby="how-title">
        <div className="how-photo card-ink">
          <Image
            src="/assets/student-laptop.jpg"
            alt="A learner working on a laptop"
            fill
            sizes="(max-width: 900px) 100vw, 36vw"
            className="cover mono"
          />
          <Notch href="#bootcamps" label="Scroll to bootcamps" />
        </div>
        <div className="how-body">
          <ol className="step-grid" data-reveal>
            {steps.map((s) => (
              <li key={s.n} className={`tile tile-${s.tone} step`}>
                <span className="skill-n">Step {s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <h2 id="how-title">From zero to shipped<br />in a weekend</h2>
        </div>
      </section>

      <ZeroClubSection />

      {/* ---------- Who it's for ---------- */}
      <section className="section wrap who" id="who" aria-labelledby="who-title">
        <div className="who-body">
          <dl className="who-list" data-reveal>
            {audience.map(([title, text]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <h2 id="who-title">Built for people who&rsquo;d rather ship than wait</h2>
        </div>
        <div className="who-photo card-ink">
          <Image
            src="/assets/student-community.jpg"
            alt="Learners working together in a classroom"
            fill
            sizes="(max-width: 900px) 100vw, 40vw"
            className="cover mono"
          />
          <Notch href="#faq" label="Scroll to questions" />
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section wrap faq" id="faq" aria-labelledby="faq-title">
        <div className="faq-intro">
          <span className="tag">FAQs</span>
          <h2 id="faq-title">Questions people ask</h2>
          <p>
            Can&rsquo;t find yours? <a href={community} {...external} className="inline-link">Ask us on WhatsApp</a>.
          </p>
        </div>
        <div className="faq-list" data-reveal>
          {questions.map(([q, a], i) => (
            <div className={`faq-item${openFaq === i ? " is-open" : ""}`} key={q}>
              <h3>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                  aria-controls={`answer-${i}`}
                >
                  <span>{q}</span>
                  <i aria-hidden="true">{openFaq === i ? <Minus size={16} /> : <Plus size={16} />}</i>
                </button>
              </h3>
              <div id={`answer-${i}`} hidden={openFaq !== i}>
                <p>{a}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Closing statement ---------- */}
      <section className="section wrap closing" aria-labelledby="closing-title" data-reveal>
        <div className="closing-copy">
          <h2 id="closing-title">Skills that pay you back this week</h2>
          <p className="closing-quote">
            &ldquo;You don&rsquo;t need three months to get started. You need the right AI workflow and two focused
            days.&rdquo;
          </p>
          <p className="small-print">Join the community, tell us what you want to make, and we&rsquo;ll point you to the right bootcamp.</p>
        </div>
        <div className="closing-side">
          <div className="closing-photo">
            <Image src="/assets/graduates.jpg" alt="Graduates celebrating together" fill sizes="(max-width: 900px) 100vw, 34vw" className="cover mono" />
          </div>
          <a href={community} {...external} className="btn btn-pink btn-block">
            Join the Vigency community <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="wrap site-footer">
        <div className="footer-card">
          <div className="footer-panel">
            <a href="#top" className="footer-logo" aria-label="Back to top">
              <Logo />
            </a>
            <span className="badge-round badge-pink">AI<br />skills</span>
            <div className="footer-photo">
              <Image src="/assets/students-campus.jpg" alt="" fill sizes="(max-width: 900px) 60vw, 22vw" className="cover mono" />
            </div>
          </div>

          <div className="footer-main">
            <nav className="footer-nav" aria-label="Footer">
              {navLinks.map(([label, id]) => (
                <a key={id} href={`#${id}`}>{label}</a>
              ))}
            </nav>
            <div className="footer-head">
              <h2>Build your<br />AI skill stack</h2>
              <Spark />
            </div>
            <div className="footer-tiles">
              <div className="tile tile-pink">
                <span className="skill-n">01</span>
                <h3>Skills</h3>
                <ul>
                  {skills.map((s) => (
                    <li key={s.n}><a href="#skills">{s.title}</a></li>
                  ))}
                </ul>
              </div>
              <div className="tile tile-gray">
                <span className="skill-n">02</span>
                <h3>Community</h3>
                <ul>
                  <li><a href={community} {...external}>WhatsApp community</a></li>
                  <li><a href="https://www.zeroclubs.xyz" {...external}>Zero Club</a></li>
                  <li><a href="#bootcamps">Upcoming bootcamps</a></li>
                  <li><a href="#faq">FAQs</a></li>
                </ul>
              </div>
            </div>
            <div className="footer-base">
              <span>&copy; {year} Vigency. AI skills for the next generation of professionals.</span>
              <a href="#top">Back to top</a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
