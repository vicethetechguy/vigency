/**
 * The five Vigency skill tracks. Shared by the landing page, the skill pages
 * (/skills/<slug>) and the admin Works manager.
 */

export const SKILL_SLUGS = ['graphics', 'video', 'ebooks', 'automation', 'development'] as const;
export type SkillSlug = (typeof SKILL_SLUGS)[number];

export type SkillTone = 'pink' | 'plum' | 'gray' | 'ink';

export type Skill = {
  slug: SkillSlug;
  n: string;
  title: string;
  /** Sub-skills; also the categories admins file works under. */
  items: string[];
  tone: SkillTone;
  /** One line for the landing page card. */
  text: string;
  /** Longer intro for the skill page. */
  intro: string;
  /** What kind of work an admin usually uploads here, shown as a hint. */
  uploadHint: string;
};

export const SKILLS: Skill[] = [
  {
    slug: 'graphics',
    n: '01',
    title: 'Graphics',
    items: ['Graphic design', 'Motion design', 'Web design'],
    tone: 'pink',
    text: 'Flyers, brand kits, animated posts and full web layouts from a single prompt system.',
    intro:
      'Flyers, brand identities, animated posts and website designs made by Vigency learners with AI workflows, in hours instead of weeks.',
    uploadHint: 'Flyers, posters, brand kits, web page designs. Add a video link for motion pieces.',
  },
  {
    slug: 'video',
    n: '02',
    title: 'Video',
    items: ['AI video creation', 'Video editing'],
    tone: 'gray',
    text: 'Generate scenes, voice and b-roll with AI, then cut them into ads and reels that hold attention.',
    intro:
      'Ads, reels and short films generated and edited with AI. Every one of these started as a prompt.',
    uploadHint: 'Paste a YouTube, Vimeo, Google Drive or MP4 link, and add a thumbnail picture.',
  },
  {
    slug: 'ebooks',
    n: '03',
    title: 'Ebooks',
    items: ['Ebook creation'],
    tone: 'gray',
    text: "Research, write, design and package an ebook that's ready to sell or give away.",
    intro: 'Ebooks researched, written, designed and packaged with AI, ready to sell or give away.',
    uploadHint: 'Upload the cover, and link to the PDF or the page where it is sold.',
  },
  {
    slug: 'automation',
    n: '04',
    title: 'Automation',
    items: ['AI agents', 'Workflow automation'],
    tone: 'ink',
    text: 'Connect your apps and let AI handle the repetitive work: replies, reports, follow-ups.',
    intro: 'AI agents and automated workflows that answer messages, send reports and follow up, without anyone pressing a button.',
    uploadHint: 'A screenshot of the workflow, plus a link to a walkthrough video if you have one.',
  },
  {
    slug: 'development',
    n: '05',
    title: 'Development',
    items: ['Websites', 'Web apps', 'Dapps', 'Mobile apps'],
    tone: 'plum',
    text: 'Describe what you want, then build, test and ship real products with AI as your pair programmer.',
    intro: 'Websites, web apps, dapps and mobile apps built and shipped with AI as a pair programmer.',
    uploadHint: 'A screenshot of the product, plus the live link or a demo video.',
  },
];

export function getSkill(slug: string): Skill | undefined {
  return SKILLS.find((s) => s.slug === slug);
}

export function isSkillSlug(value: unknown): value is SkillSlug {
  return typeof value === 'string' && (SKILL_SLUGS as readonly string[]).includes(value);
}
