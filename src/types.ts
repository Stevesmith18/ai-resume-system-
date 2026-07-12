/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CandidateProfile {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  education: {
    degree: string;
    institution: string;
    year: string;
    gpa?: string;
  }[];
  experience: {
    role: string;
    company: string;
    duration: string;
    description: string;
  }[];
  projects: {
    title: string;
    description: string;
    technologies: string[];
  }[];
  certifications: string[];
  achievements: string[];
}

export interface JobDescription {
  id: string;
  title: string;
  company: string;
  skills: string[];
  experience: string;
  responsibilities: string[];
  rawText: string;
}

export interface ATSScoreBreakdown {
  overall: number;
  skillMatch: number;
  experienceMatch: number;
  keywordMatch: number;
  formattingScore: number;
  similarityScore: number;
}

export interface FeatureImpact {
  feature: string;
  impact: number; // positive (e.g., 12) or negative (e.g., -8)
  type: 'positive' | 'negative';
  description: string;
}

export interface LLMFeedback {
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

export interface SkillGap {
  matching: string[];
  missing: string[];
  extra: string[];
}

export interface CareerRecommendation {
  role: string;
  reason: string;
  marketDemand: 'High' | 'Medium' | 'Low';
}

export interface LearningCourse {
  title: string;
  provider: string;
  skillsTaught: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
}

export interface MatchResult {
  id: string;
  candidateId: string;
  jobId: string;
  candidateName: string;
  jobTitle: string;
  atsScore: ATSScoreBreakdown;
  explainableAI: FeatureImpact[];
  feedback: LLMFeedback;
  skillGap: SkillGap;
  careerRecommendations: CareerRecommendation[];
  learningRecommendations: LearningCourse[];
  parsedProfile: CandidateProfile;
  matchedAt: string;
}
