import { BookOpen, Clapperboard, Code2, Palette, Workflow, type LucideIcon } from "lucide-react";
import type { SkillSlug } from "@/lib/skills";

export const SKILL_ICONS: Record<SkillSlug, LucideIcon> = {
  graphics: Palette,
  video: Clapperboard,
  ebooks: BookOpen,
  automation: Workflow,
  development: Code2,
};
