/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CandidateProfile } from "./types";

// Reads a resume with simple text rules when Gemini is not available.
// It only returns details that are in the text. Anything it cannot find stays empty.

const KNOWN_SKILLS = ["Python", "JavaScript", "TypeScript", "React", "Node.js", "Express", "FastAPI", "SQL", "PostgreSQL", "Docker", "Kubernetes", "AWS", "Google Cloud", "PyTorch", "TensorFlow", "Scikit-learn", "Git", "Pandas", "Tailwind CSS", "Vite"];

const HEADING = /^(?:(?:technical|key|core|work|professional|academic)\s+)?(skills?|education|experience|employment(?:\s+history)?|history|projects?|certifications?|certificates|achievements?|awards|summary|objective|profile|languages|interests|hobbies|references|declaration|contact)\s*(?::\s*(.*))?$/i;

type Section = "skills" | "education" | "experience" | "projects" | "certifications" | "achievements" | "other";

function sectionFor(heading: string): Section {
  const h = heading.toLowerCase();
  if (h.startsWith("skill")) return "skills";
  if (h.startsWith("education")) return "education";
  if (h.startsWith("experience") || h.startsWith("employment") || h === "history") return "experience";
  if (h.startsWith("project")) return "projects";
  if (h.startsWith("certif")) return "certifications";
  if (h.startsWith("achievement") || h === "awards") return "achievements";
  return "other";
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function readResumeText(rawText: string): CandidateProfile {
  const lines = rawText
    .split(/\r?\n/)
    .map(l => l.replace(/^[\s•*#-]+/, "").trim())
    .filter(l => l.length > 0);

  // Group the lines under the heading they belong to
  const sections: Record<Section, string[]> = {
    skills: [], education: [], experience: [], projects: [], certifications: [], achievements: [], other: []
  };
  let current: Section = "other";
  for (const line of lines) {
    const heading = line.match(HEADING);
    // "Languages: Python, SQL" inside a skills section is a list of skills, not a new section
    const isSkillGroup = current === "skills" && /^languages\s*:\s*\S/i.test(line);
    if (heading && !isSkillGroup) {
      current = sectionFor(heading[1]);
      if (heading[2]) sections[current].push(heading[2].trim());
    } else {
      sections[current].push(line);
    }
  }

  const listedSkills = sections.skills
    .flatMap(l => l.replace(/^[^:,]{1,30}:\s*/, "").split(/[,;|•]/))
    .map(s => s.trim().replace(/\.$/, ""))
    .filter(s => s.length > 0 && s.length <= 40);
  const mentionedSkills = KNOWN_SKILLS.filter(skill => new RegExp(`\\b${escapeRegExp(skill)}\\b`, "i").test(rawText));
  const skills: string[] = [];
  for (const skill of [...listedSkills, ...mentionedSkills]) {
    if (!skills.some(s => s.toLowerCase() === skill.toLowerCase())) skills.push(skill);
  }

  const email = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] ?? "";
  const phone = rawText.match(/(?:\+?\d{1,3}[- ]?)?(?:\(?\d{3}\)?[- ]?\d{3}[- ]?\d{4}|\d{5}[- ]\d{5})/)?.[0] ?? "";
  const name = lines
    .slice(0, 3)
    .find(l => l.length < 40 && !/[@:\d]/.test(l) && !HEADING.test(l) && !/resume|curriculum vitae/i.test(l)) ?? "Unnamed candidate";

  return {
    name,
    email,
    phone,
    skills,
    education: sections.education.map(line => ({ degree: line, institution: "", year: "" })),
    experience: sections.experience.length > 0
      ? [{ role: "", company: "", duration: "", description: sections.experience.join("\n") }]
      : [],
    projects: sections.projects.length > 0
      ? [{ title: "", description: sections.projects.join("\n"), technologies: [] }]
      : [],
    certifications: sections.certifications,
    achievements: sections.achievements
  };
}
