/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Lazy load Gemini API
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing. Please set it in your Secrets panel in the AI Studio UI.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Interfaces copied for backend typings
import { CandidateProfile, JobDescription, MatchResult } from "./src/types.js";

// Hardcoded Job Descriptions
const initialJobs: JobDescription[] = [
  {
    id: "job-1",
    title: "Software Engineer",
    company: "CloudScale Tech",
    skills: ["Python", "FastAPI", "AWS", "Docker", "SQL", "Kubernetes"],
    experience: "3+ years",
    responsibilities: [
      "Design, develop, and maintain robust API services using Python and FastAPI.",
      "Deploy and manage containerized services on AWS using Docker and Kubernetes.",
      "Optimize relational database schemas and queries for SQL servers.",
      "Collaborate with frontend teams to integrate web interfaces."
    ],
    rawText: "Job Title: Software Engineer\nCompany: CloudScale Tech\nRequirements: 3+ years experience with Python, FastAPI, SQL, AWS, Docker, and Kubernetes. Responsibilities: Design, develop, and deploy robust APIs and backend microservices."
  },
  {
    id: "job-2",
    title: "Machine Learning Engineer",
    company: "NeuralApex AI",
    skills: ["Python", "PyTorch", "TensorFlow", "Scikit-learn", "Docker", "Machine Learning", "Deep Learning"],
    experience: "4+ years",
    responsibilities: [
      "Train, fine-tune, and evaluate deep learning and statistical machine learning models.",
      "Deploy scalable inference endpoints using Docker and Triton/FastAPI.",
      "Design data pipelines for training large-scale model architectures.",
      "Implement computer vision or NLP systems in production codebases."
    ],
    rawText: "Job Title: Machine Learning Engineer\nCompany: NeuralApex AI\nRequirements: 4+ years training machine learning and deep learning models with PyTorch, TensorFlow, Scikit-learn, and Python. Docker and cloud deployment experience a plus."
  },
  {
    id: "job-3",
    title: "Frontend Engineer",
    company: "PixelCraft Labs",
    skills: ["React", "TypeScript", "Tailwind CSS", "Vite", "Responsive Design", "CSS", "Jest"],
    experience: "2+ years",
    responsibilities: [
      "Build highly interactive, smooth, and accessible React interfaces.",
      "Style applications with pixel-perfection using Tailwind CSS.",
      "Configure modern bundling pipelines with Vite and TypeScript.",
      "Write unit and integration tests with Jest/React Testing Library."
    ],
    rawText: "Job Title: Frontend Engineer\nCompany: PixelCraft Labs\nRequirements: 2+ years building responsive single page applications with React, TypeScript, Tailwind CSS, and Vite. Familiarity with Jest testing."
  },
  {
    id: "job-4",
    title: "Data Scientist",
    company: "Infolytix Analytics",
    skills: ["Python", "SQL", "Pandas", "NumPy", "Scikit-learn", "Tableau", "Statistics"],
    experience: "3+ years",
    responsibilities: [
      "Analyze multi-million row datasets to discover operational efficiencies and insights.",
      "Build regression, classification, and clustering models for business forecasts.",
      "Create interactive visual analytics dashboards using Tableau and Seaborn.",
      "Design and execute A/B testing protocols to evaluate product features."
    ],
    rawText: "Job Title: Data Scientist\nCompany: Infolytix Analytics\nRequirements: 3+ years experience with Python, SQL, statistical modeling, Pandas, NumPy, and Tableau dashboards."
  }
];

// In-Memory state for Candidates and Match Results
let candidates: CandidateProfile[] = [
  {
    name: "Alex Mercer",
    email: "alex.mercer@gmail.com",
    phone: "+1 (555) 342-9981",
    skills: ["Python", "TensorFlow", "Scikit-learn", "SQL", "React", "Docker", "Pandas", "Git", "Machine Learning"],
    education: [
      {
        degree: "M.S. in Computer Science (AI Specialization)",
        institution: "Stanford University",
        year: "2020 - 2022",
        gpa: "3.9"
      },
      {
        degree: "B.S. in Computer Science",
        institution: "University of Washington",
        year: "2016 - 2020"
      }
    ],
    experience: [
      {
        role: "Machine Learning Associate",
        company: "Synthetix AI",
        duration: "2022 - Present",
        description: "Built and evaluated computer vision classifiers reducing error rates by 15%. Structured Python Pandas pipelines to process over 2TB of raw image data."
      },
      {
        role: "Software Developer Intern",
        company: "WebWorks Inc",
        duration: "Summer 2019",
        description: "Developed and polished responsive dashboard interfaces using React and Redux. Wrote SQL queries and integrated endpoints."
      }
    ],
    projects: [
      {
        title: "Object Extraction Model",
        description: "Trained a YOLOv5 model on custom datasets, containerized with Docker, deployed on AWS ECS.",
        technologies: ["Python", "TensorFlow", "Docker", "AWS"]
      }
    ],
    certifications: ["TensorFlow Developer Certificate", "AWS Solutions Architect"],
    achievements: ["Stanford Graduate Fellowship recipient", "Top 5% in Kaggle Image Recognition Challenge"]
  },
  {
    name: "Sarah Connor",
    email: "sarah.connor@protonmail.com",
    phone: "+1 (555) 789-1234",
    skills: ["Python", "FastAPI", "SQL", "PostgreSQL", "AWS", "Docker", "Redis", "Nginx", "Git"],
    education: [
      {
        degree: "B.S. in Software Engineering",
        institution: "Georgia Institute of Technology",
        year: "2017 - 2021",
        gpa: "3.75"
      }
    ],
    experience: [
      {
        role: "Backend Software Engineer",
        company: "DataStream Co",
        duration: "2021 - Present",
        description: "Architected RESTful microservices using Python, FastAPI and PostgreSQL. Implemented Docker containerization and CI/CD pipelines deploying to AWS ECS."
      }
    ],
    projects: [
      {
        title: "High-Throughput Transactions API",
        description: "Optimized SQL queries and established a Redis caching tier resulting in 40% latency reduction.",
        technologies: ["FastAPI", "Redis", "PostgreSQL", "Docker"]
      }
    ],
    certifications: ["Certified Kubernetes Administrator (CKA)", "AWS SysOps Administrator"],
    achievements: ["Employee of the Quarter, Q3 2023", "Lead developer for legacy migration project"]
  },
  {
    name: "Ada Lovelace",
    email: "ada.lovelace@tech-pioneers.org",
    phone: "+1 (555) 123-4567",
    skills: ["React", "TypeScript", "Tailwind CSS", "Vite", "JavaScript", "CSS", "HTML", "Jest", "Git"],
    education: [
      {
        degree: "B.F.A in Interaction Design",
        institution: "Carnegie Mellon University",
        year: "2019 - 2023",
        gpa: "3.85"
      }
    ],
    experience: [
      {
        role: "Frontend Engineer",
        company: "PixelCraft Labs",
        duration: "2023 - Present",
        description: "Crafted modular reusable components in React and TypeScript. Styled immersive web portals using Tailwind CSS with fluid animations."
      }
    ],
    projects: [
      {
        title: "Adaptive Data Analytics Viewport",
        description: "Built a bento-style telemetry visualization viewport with high accessibility rankings and rapid compilation with Vite.",
        technologies: ["React", "TypeScript", "Tailwind CSS", "Vite"]
      }
    ],
    certifications: ["Meta Frontend Developer Professional Certificate"],
    achievements: ["Outstanding Senior Interaction Design Project award", "Contributed 10+ pull requests to Lucide Icons open source library"]
  },
  {
    name: "Linus Torvalds",
    email: "linus.t@kernel-core.org",
    phone: "+1 (555) 987-6543",
    skills: ["Python", "SQL", "Pandas", "NumPy", "Scikit-learn", "Statistics", "Machine Learning", "Tableau", "Git"],
    education: [
      {
        degree: "Ph.D. in Applied Statistics",
        institution: "University of Michigan",
        year: "2017 - 2021"
      },
      {
        degree: "B.S. in Mathematics",
        institution: "University of Helsinki",
        year: "2013 - 2017"
      }
    ],
    experience: [
      {
        role: "Senior Data Scientist",
        company: "StatNexus Solutions",
        duration: "2021 - Present",
        description: "Developed statistical algorithms for automated predictive analytics dashboards. Conducted deep dive Pandas/NumPy exploration of market trends."
      }
    ],
    projects: [
      {
        title: "Dynamic Customer Churn Predictor",
        description: "Designed multi-variable classification models with Scikit-learn, yielding an 89% precision score.",
        technologies: ["Python", "Scikit-learn", "Pandas", "Tableau"]
      }
    ],
    certifications: ["Google Professional Data Engineer", "SAS Certified Advanced Programmer"],
    achievements: ["Featured Speaker at PyData 2024", "Developed open-source stats helper library with 2k+ Github Stars"]
  }
];

// Pre-Calculated Match results database
let matchResults: MatchResult[] = [
  // Alex Mercer (ML Engineer / Software Engineer matches)
  {
    id: "match-alex-ml",
    candidateId: "Alex Mercer",
    jobId: "job-2", // ML Engineer
    candidateName: "Alex Mercer",
    jobTitle: "Machine Learning Engineer",
    atsScore: {
      overall: 91,
      skillMatch: 95,
      experienceMatch: 85,
      keywordMatch: 92,
      formattingScore: 90,
      similarityScore: 92
    },
    explainableAI: [
      { feature: "TensorFlow & ML Skills", impact: 14, type: "positive", description: "Direct match with core deep learning criteria." },
      { feature: "Python Mastery", impact: 12, type: "positive", description: "In-depth application across industry and academia." },
      { feature: "Docker Experience", impact: 8, type: "positive", description: "Successfully deployed containerized machine learning models." },
      { feature: "Missing PyTorch", impact: -8, type: "negative", description: "Job description emphasizes PyTorch alongside TensorFlow." },
      { feature: "Experience Duration", impact: -5, type: "negative", description: "Has ~2-3 years, job prefers 4+ years." }
    ],
    feedback: {
      strengths: [
        "Rigorous technical foundation from Stanford with a focused M.S. in Computer Science.",
        "Practical experience deploying containerized YOLO models using Docker.",
        "Strong skill coverage across machine learning libraries like TensorFlow and Scikit-learn."
      ],
      weaknesses: [
        "No direct evidence of PyTorch in the projects or skills profile.",
        "Total experience duration is slightly under the preferred 4+ years.",
        "Limited exposure to pipeline tooling (e.g. Triton, MLflow)."
      ],
      recommendations: [
        "Include a specific project utilizing PyTorch to demonstrate framework flexibility.",
        "Highlight any model optimization achievements (e.g. quantization, throughput metrics).",
        "Add deployment details to show how computer vision classifiers are served."
      ]
    },
    skillGap: {
      matching: ["Python", "TensorFlow", "Scikit-learn", "Docker", "Machine Learning"],
      missing: ["PyTorch", "Deep Learning"],
      extra: ["React", "SQL", "Pandas", "Git"]
    },
    careerRecommendations: [
      { role: "Computer Vision Engineer", reason: "Demonstrated custom YOLO classification work and background in image parsing.", marketDemand: "High" },
      { role: "AI Software Engineer", reason: "Blends fullstack web capabilities (React) with extensive server-side machine learning deployments.", marketDemand: "High" }
    ],
    learningRecommendations: [
      { title: "PyTorch for Deep Learning Bootcamp", provider: "Udemy", skillsTaught: ["PyTorch", "Deep Learning"], difficulty: "Intermediate", duration: "18 hours" },
      { title: "Machine Learning Engineering at Scale", provider: "Coursera", skillsTaught: ["Deep Learning", "Triton Server", "MLflow"], difficulty: "Advanced", duration: "24 hours" }
    ],
    parsedProfile: candidates[0],
    matchedAt: new Date().toISOString()
  },
  {
    id: "match-alex-se",
    candidateId: "Alex Mercer",
    jobId: "job-1", // Software Engineer
    candidateName: "Alex Mercer",
    jobTitle: "Software Engineer",
    atsScore: {
      overall: 78,
      skillMatch: 75,
      experienceMatch: 80,
      keywordMatch: 74,
      formattingScore: 90,
      similarityScore: 73
    },
    explainableAI: [
      { feature: "Python & SQL Core", impact: 12, type: "positive", description: "Solid backend and database scripting foundation." },
      { feature: "Docker Deployments", impact: 10, type: "positive", description: "Highly beneficial for team container environment setup." },
      { feature: "Missing FastAPI", impact: -12, type: "negative", description: "Primary framework requested in responsibilities is absent." },
      { feature: "Missing AWS", impact: -9, type: "negative", description: "Cloud Infrastructure is heavily requested by CloudScale." },
      { feature: "Missing Kubernetes", impact: -6, type: "negative", description: "Missing advanced orchestration stack." }
    ],
    feedback: {
      strengths: [
        "Outstanding educational background in Computer Science.",
        "Demonstrated understanding of database structures and SQL integrations.",
        "Strong container engineering basics using Docker."
      ],
      weaknesses: [
        "No FastAPI or equivalent modern web API framework specified in profile.",
        "Absent cloud engineering indicators specifically on AWS.",
        "Lacks enterprise API integration and orchestration coverage."
      ],
      recommendations: [
        "Create a FastAPI-based backend service on Github to demonstrate rapid REST API development.",
        "Familiarize with AWS Lambda, ECS, or RDS and add them to the skills section.",
        "Incorporate keywords such as APIs, Microservices, and Cloud Deployment."
      ]
    },
    skillGap: {
      matching: ["Python", "SQL", "Docker"],
      missing: ["FastAPI", "AWS", "Kubernetes"],
      extra: ["TensorFlow", "Scikit-learn", "React", "Pandas", "Git", "Machine Learning"]
    },
    careerRecommendations: [
      { role: "Backend Developer", reason: "Good foundation in Python scripting, databases, and general system architecture.", marketDemand: "High" },
      { role: "MLOps Engineer", reason: "Combines ML model packaging with solid core backend containerization practices.", marketDemand: "Medium" }
    ],
    learningRecommendations: [
      { title: "FastAPI Complete course", provider: "Coursera", skillsTaught: ["FastAPI"], difficulty: "Intermediate", duration: "8 hours" },
      { title: "AWS Cloud Practitioner & ECS", provider: "Udemy", skillsTaught: ["AWS", "Kubernetes"], difficulty: "Beginner", duration: "12 hours" }
    ],
    parsedProfile: candidates[0],
    matchedAt: new Date().toISOString()
  },
  // Sarah Connor matches
  {
    id: "match-sarah-se",
    candidateId: "Sarah Connor",
    jobId: "job-1", // Software Engineer
    candidateName: "Sarah Connor",
    jobTitle: "Software Engineer",
    atsScore: {
      overall: 93,
      skillMatch: 95,
      experienceMatch: 92,
      keywordMatch: 94,
      formattingScore: 92,
      similarityScore: 94
    },
    explainableAI: [
      { feature: "FastAPI & Python stack", impact: 15, type: "positive", description: "Primal technology stack matching CloudScale requirements." },
      { feature: "AWS & Docker deploy", impact: 13, type: "positive", description: "Direct fit for active cloud container deployment responsibilities." },
      { feature: "SQL & DB Optimization", impact: 10, type: "positive", description: "Strong PostgreSQL indexing and caching experience." },
      { feature: "Missing Kubernetes", impact: -7, type: "negative", description: "Infrastructure requires Kubernetes which is not strictly highlighted." }
    ],
    feedback: {
      strengths: [
        "Flawless matches in modern backend APIs utilizing Python and FastAPI.",
        "Active server container deployments on AWS ECS.",
        "Strong performance metrics (40% latency reduction via Redis)."
      ],
      weaknesses: [
        "Missing specific orchestration examples with Kubernetes.",
        "No direct client-side integration/collaboration highlights.",
        "Experience limited to a single primary company since graduation."
      ],
      recommendations: [
        "Integrate basic Kubernetes configurations (Minikube or EKS) into portfolio projects.",
        "Describe collaborative workflows with frontend teams in achievements.",
        "Obtain a AWS Developer certification to reinforce cloud credentials."
      ]
    },
    skillGap: {
      matching: ["Python", "FastAPI", "AWS", "Docker", "SQL"],
      missing: ["Kubernetes"],
      extra: ["PostgreSQL", "Redis", "Nginx", "Git"]
    },
    careerRecommendations: [
      { role: "Senior Backend Developer", reason: "Exhibits exceptional API design efficiency, database caching, and cloud deployments.", marketDemand: "High" },
      { role: "DevOps Engineer", reason: "Excellent base in Nginx, Docker, SysOps, AWS and CI/CD pipelines.", marketDemand: "Medium" }
    ],
    learningRecommendations: [
      { title: "Kubernetes Certified Admin", provider: "Udemy", skillsTaught: ["Kubernetes"], difficulty: "Advanced", duration: "25 hours" }
    ],
    parsedProfile: candidates[1],
    matchedAt: new Date().toISOString()
  },
  // Ada Lovelace matches
  {
    id: "match-ada-fe",
    candidateId: "Ada Lovelace",
    jobId: "job-3", // Frontend
    candidateName: "Ada Lovelace",
    jobTitle: "Frontend Engineer",
    atsScore: {
      overall: 95,
      skillMatch: 97,
      experienceMatch: 90,
      keywordMatch: 95,
      formattingScore: 96,
      similarityScore: 95
    },
    explainableAI: [
      { feature: "React & TypeScript", impact: 15, type: "positive", description: "100% stack match for modular frontend architectures." },
      { feature: "Tailwind CSS & Vite", impact: 12, type: "positive", description: "Modern bundling and styling standards matched perfectly." },
      { feature: "Jest & Testing", impact: 10, type: "positive", description: "Direct testing credentials reduce code failure risk." },
      { feature: "Interaction Design degree", impact: 8, type: "positive", description: "Highly relevant background for complex interface layout." }
    ],
    feedback: {
      strengths: [
        "Highly specialized frontend expertise matching every item of PixelCraft requirements.",
        "Prestigious interaction design background from Carnegie Mellon.",
        "Active open-source contributor showing strong community leadership."
      ],
      weaknesses: [
        "Relatively low years of experience (1-2 years since graduation).",
        "No backend proxy or serverless architecture exposure on profile.",
        "No major state management libraries listed (e.g. Redux, Zustand)."
      ],
      recommendations: [
        "Include references to state management frameworks in projects section.",
        "Highlight collaborative API design experience with backend teams.",
        "Include visual references or portfolioweb links on the CV layout."
      ]
    },
    skillGap: {
      matching: ["React", "TypeScript", "Tailwind CSS", "Vite", "Jest", "CSS"],
      missing: ["Responsive Design"],
      extra: ["JavaScript", "HTML", "Git"]
    },
    careerRecommendations: [
      { role: "UI/UX Developer", reason: "Leverages the interaction design degree with modern React visual implementation skills.", marketDemand: "High" },
      { role: "Fullstack Web Developer", reason: "Extremely strong client side layout foundation ready to connect to Node/Python APIs.", marketDemand: "High" }
    ],
    learningRecommendations: [
      { title: "Advanced Responsive Web Design Practices", provider: "Coursera", skillsTaught: ["Responsive Design"], difficulty: "Intermediate", duration: "10 hours" }
    ],
    parsedProfile: candidates[2],
    matchedAt: new Date().toISOString()
  },
  // Linus Torvalds matches
  {
    id: "match-linus-ds",
    candidateId: "Linus Torvalds",
    jobId: "job-4", // Data Scientist
    candidateName: "Linus Torvalds",
    jobTitle: "Data Scientist",
    atsScore: {
      overall: 96,
      skillMatch: 98,
      experienceMatch: 95,
      keywordMatch: 96,
      formattingScore: 92,
      similarityScore: 97
    },
    explainableAI: [
      { feature: "Python & SQL Core", impact: 15, type: "positive", description: "Flawless foundational alignment with data pipelines." },
      { feature: "Pandas, NumPy, Scikit", impact: 14, type: "positive", description: "Direct coverage of data mining and predictive algorithm needs." },
      { feature: "Tableau & Dashboards", impact: 11, type: "positive", description: "Matches criteria for analytical insights reporting." },
      { feature: "Ph.D. Statistics", impact: 9, type: "positive", description: "Extremely valuable academic pedigree for modeling accuracy." }
    ],
    feedback: {
      strengths: [
        "Phenomenal statistical background with an active doctoral degree.",
        "Demonstrated success building high-precision (89%) predictive models.",
        "Active open-source creator (2k+ stars) with deep analytical expertise."
      ],
      weaknesses: [
        "Does not explicitly detail large-scale database queries (e.g. Spark, Snowflake).",
        "Limited cloud deployment representation (AWS/Azure).",
        "No mention of modern version control integration workflows."
      ],
      recommendations: [
        "Reference specific cloud tools or warehouse stacks (e.g. Snowflake) in projects.",
        "Highlight any database tuning or high-throughput queries.",
        "Integrate basic cloud architecture keywords to attract enterprise opportunities."
      ]
    },
    skillGap: {
      matching: ["Python", "SQL", "Pandas", "NumPy", "Scikit-learn", "Tableau", "Statistics"],
      missing: [],
      extra: ["Machine Learning", "Git"]
    },
    careerRecommendations: [
      { role: "Lead Quantitative Analyst", reason: "Leverages doctoral level stats background with Python modeling for high value forecasts.", marketDemand: "High" },
      { role: "Machine Learning Researcher", reason: "High capacity for custom statistical model design and open source scientific tooling.", marketDemand: "High" }
    ],
    learningRecommendations: [
      { title: "Cloud Data Engineering with Google Cloud", provider: "Google Cloud", skillsTaught: ["Google Professional Data Engineer", "Snowflake"], difficulty: "Advanced", duration: "32 hours" }
    ],
    parsedProfile: candidates[3],
    matchedAt: new Date().toISOString()
  }
];

// Helper to concatenate candidate text for embedding extraction
function getCandidateFullText(profile: CandidateProfile): string {
  const parts = [
    `Name: ${profile.name}`,
    `Skills: ${profile.skills.join(", ")}`,
    `Education: ${profile.education.map(e => `${e.degree} at ${e.institution} (${e.year})`).join("; ")}`,
    `Experience: ${profile.experience.map(exp => `${exp.role} at ${exp.company} (${exp.duration}) - ${exp.description}`).join("; ")}`,
    `Projects: ${profile.projects.map(p => `${p.title}: ${p.description} (${p.technologies.join(", ")})`).join("; ")}`,
    `Certifications: ${profile.certifications.join(", ")}`,
    `Achievements: ${profile.achievements.join(", ")}`
  ];
  return parts.join("\n");
}

// REST APIs
app.get("/api/status", (req, res) => {
  res.json({ aiReady: Boolean(process.env.GEMINI_API_KEY) });
});

app.get("/api/jobs", (req, res) => {
  res.json(initialJobs);
});

app.post("/api/jobs", (req, res) => {
  const { title, company, skills, experience, responsibilities, rawText } = req.body;
  if (!title || !company) {
    return res.status(400).json({ error: "Title and Company are required." });
  }
  
  const newJob: JobDescription = {
    id: `job-${Date.now()}`,
    title,
    company,
    skills: Array.isArray(skills) ? skills : skills.split(",").map((s: string) => s.trim()),
    experience: experience || "Any",
    responsibilities: Array.isArray(responsibilities) ? responsibilities : (responsibilities ? responsibilities.split("\n").filter((r: string) => r.trim().length > 0) : []),
    rawText: rawText || `${title} role at ${company}. Required skills: ${skills}.`
  };
  
  initialJobs.push(newJob);
  res.json(newJob);
});

app.get("/api/candidates", (req, res) => {
  res.json(candidates);
});

app.get("/api/matches", (req, res) => {
  res.json(matchResults);
});

// Real-time vector calculation helper
async function getVectorSimilarity(resumeText: string, jdText: string): Promise<number> {
  try {
    const ai = getGeminiClient();
    
    // Resume Embedding
    const resumeEmbedResult = await ai.models.embedContent({
      model: 'gemini-embedding-2-preview',
      contents: resumeText
    });
    
    // JD Embedding
    const jdEmbedResult = await ai.models.embedContent({
      model: 'gemini-embedding-2-preview',
      contents: jdText
    });
    
    const resumeRes = resumeEmbedResult as any;
    const jdRes = jdEmbedResult as any;
    
    const resumeVec = resumeRes.embedding?.values || resumeRes.embeddings?.[0]?.values;
    const jdVec = jdRes.embedding?.values || jdRes.embeddings?.[0]?.values;
    
    if (!resumeVec || !jdVec) {
      console.log("Vector values missing from response. Using default fallback.");
      return 0.75;
    }
    
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < resumeVec.length; i++) {
      dotProduct += resumeVec[i] * jdVec[i];
      normA += resumeVec[i] * resumeVec[i];
      normB += jdVec[i] * jdVec[i];
    }
    
    const similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    // Normalize cosine similarity from [-1, 1] to [0, 1] range safely
    return Math.max(0, Math.min(1, (similarity + 1) / 2));
  } catch (error) {
    console.error("Vector embedding retrieval failed:", error);
    return 0.75; // Fallback similarity score
  }
}

// 1. Resume Parsing API
app.post("/api/resume/parse", async (req, res) => {
  const { resumeText, fileData, mimeType, purpose } = req.body;
  // The job form also uses this route to turn a short request into job details
  const isJobRequest = purpose === "job";
  
  if (!resumeText && !fileData) {
    return res.status(400).json({ error: "Missing resume details. Please upload a file or paste content." });
  }

  try {
    const ai = getGeminiClient();
    
    let promptInput: any;
    if (fileData && mimeType) {
      // Base64 file parsing directly using Gemini multimodal capability
      const base64Clean = fileData.split(",")[1] || fileData;
      promptInput = {
        parts: [
          {
            inlineData: {
              data: base64Clean,
              mimeType: mimeType
            }
          },
          {
            text: "Extract and structure all details of the resume. Conform strictly to the JSON schema specified."
          }
        ]
      };
    } else {
      promptInput = `Extract and structure all details of this resume:\n\n${resumeText}`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptInput,
      config: {
        systemInstruction: isJobRequest
          ? "You are an expert recruitment system. Draft a job description from the request and return structured JSON strictly matching the requested schema. Put the job title in name, the required skills in skills, and one responsibility in the description of each experience entry."
          : "You are an expert recruitment parser system. Extract the details from the resume and return structured JSON strictly matching the requested schema. Only include information that is stated in the resume. Never guess, infer or invent details. If something is missing, use an empty string or an empty array.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: isJobRequest ? "Job title." : "Candidate's full name as written in the resume. Empty if not stated." },
            email: { type: Type.STRING, description: "Email address. Default to empty." },
            phone: { type: Type.STRING, description: "Phone number. Default to empty." },
            skills: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Array of technical, programming, tools, soft skills." },
            education: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  degree: { type: Type.STRING, description: "Degree name, e.g., B.S. Computer Science." },
                  institution: { type: Type.STRING, description: "College or university." },
                  year: { type: Type.STRING, description: "Date range or graduation year." },
                  gpa: { type: Type.STRING, description: "GPA if specified." }
                },
                required: ["degree", "institution", "year"]
              }
            },
            experience: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  role: { type: Type.STRING, description: "Job title." },
                  company: { type: Type.STRING, description: "Company name." },
                  duration: { type: Type.STRING, description: "Date range of employment." },
                  description: { type: Type.STRING, description: "Key duties, tech stack and impact." }
                },
                required: ["role", "company", "duration", "description"]
              }
            },
            projects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Project name." },
                  description: { type: Type.STRING, description: "Details of the project." },
                  technologies: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Technologies utilized." }
                },
                required: ["title", "description", "technologies"]
              }
            },
            certifications: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Credentials or certifications." },
            achievements: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Notable accomplishments or awards." }
          },
          required: ["name", "email", "phone", "skills", "education", "experience", "projects", "certifications", "achievements"]
        }
      }
    });

    const parsedJsonText = response.text?.trim() || "{}";
    const profile: CandidateProfile = JSON.parse(parsedJsonText);
    
    if (!isJobRequest) {
      profile.name = profile.name?.trim() || "Unnamed candidate";

      // Add to in-memory candidates
      const alreadyExists = candidates.some(c => c.name.toLowerCase() === profile.name.toLowerCase());
      if (!alreadyExists) {
        candidates.push(profile);
      }
    }
    
    res.json(profile);
  } catch (error: any) {
    console.error("Resume Parsing failed:", error);
    res.status(500).json({ error: error.message || "Failed to parse the resume. Please check your Gemini API key." });
  }
});

// 2. Similarity and Advanced ATS Match API
app.post("/api/match", async (req, res) => {
  const { profile, jobId } = req.body;
  if (!profile || !jobId) {
    return res.status(400).json({ error: "Profile and Job Description selection are required." });
  }

  const job = initialJobs.find(j => j.id === jobId);
  if (!job) {
    return res.status(404).json({ error: "Job Description not found." });
  }

  try {
    const ai = getGeminiClient();
    
    // Phase 5, 6 & 7: Vector Embeddings and Cosine Similarity
    const resumeFullText = getCandidateFullText(profile);
    const jdFullText = `${job.title} role at ${job.company}.\nRequirements: ${job.skills.join(", ")}; experience: ${job.experience}.\nResponsibilities:\n${job.responsibilities.join("\n")}\nRaw context: ${job.rawText}`;
    
    const similarityScore = await getVectorSimilarity(resumeFullText, jdFullText);
    const similarityPercent = Math.round(similarityScore * 100);

    // Call Gemini with matching schema to predict ATS Scores, explainability and feedbacks
    const matchPrompt = `
      Compare the candidate profile below to the target Job Description.
      Vector Cosine Similarity is already pre-calculated at: ${similarityPercent}%
      
      CANDIDATE:
      ${JSON.stringify(profile, null, 2)}
      
      JOB DESCRIPTION:
      ${JSON.stringify(job, null, 2)}
      
      Generate a thorough score analysis aligning with the provided schema. In the explainableAI list:
      - Include 4-6 features.
      - Positives: e.g., 'Mastery of FastAPI (+10)', 'Relevant Masters Degree (+8)'.
      - Negatives: e.g., 'Missing Kubernetes (-12)', 'No AWS cloud portfolio evidence (-7)'.
      - Quantify the impacts. Make sure the overall score, skill match, experience match, keyword match, and formatting scores are mathematically cohesive.
      - Address skill gaps: identify which required skills are matched, missing, or extra.
      - Recommend 2-3 personalized career roles.
      - Recommend 2-3 specific learning courses to address the missing skills, complete with title, provider, skills taught, difficulty, and duration.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: matchPrompt,
      config: {
        systemInstruction: "You are a professional recruiting matchmaker and senior HR technician. Analyze the candidate fit, skills compatibility, gap matrix, and potential career paths based on the requested JSON schema. Do not output anything other than standard JSON.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            atsScore: {
              type: Type.OBJECT,
              properties: {
                overall: { type: Type.INTEGER, description: "Overall rating out of 100. Must logically weigh skills, experience, and the pre-computed similarity of " + similarityPercent + "%." },
                skillMatch: { type: Type.INTEGER, description: "Score out of 100 representing direct matches in candidate technical keywords." },
                experienceMatch: { type: Type.INTEGER, description: "Score out of 100 for career duration, role hierarchy, and projects compatibility." },
                keywordMatch: { type: Type.INTEGER, description: "Score out of 100 for core context terminologies match." },
                formattingScore: { type: Type.INTEGER, description: "Score out of 100 evaluating candidate resume structure completeness." }
              },
              required: ["overall", "skillMatch", "experienceMatch", "keywordMatch", "formattingScore"]
            },
            explainableAI: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  feature: { type: Type.STRING, description: "Specific criteria evaluated, e.g., 'Docker container packaging' or 'AWS architecture'." },
                  impact: { type: Type.INTEGER, description: "Positive or negative integer effect on overall score, e.g., 12 or -8." },
                  type: { type: Type.STRING, description: "Must be 'positive' or 'negative'." },
                  description: { type: Type.STRING, description: "Short rationale." }
                },
                required: ["feature", "impact", "type", "description"]
              }
            },
            feedback: {
              type: Type.OBJECT,
              properties: {
                strengths: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 prominent candidate highlights." },
                weaknesses: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 noticeable skill/project gaps." },
                recommendations: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 clear, actionable items for candidate improvement." }
              },
              required: ["strengths", "weaknesses", "recommendations"]
            },
            skillGap: {
              type: Type.OBJECT,
              properties: {
                matching: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Skills present in both JD and Candidate list." },
                missing: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Required JD skills missing in Candidate list." },
                extra: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Additional Candidate skills not required by this specific JD." }
              },
              required: ["matching", "missing", "extra"]
            },
            careerRecommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  role: { type: Type.STRING, description: "Target alternative title." },
                  reason: { type: Type.STRING, description: "Direct fit argument linking skills to title." },
                  marketDemand: { type: Type.STRING, description: "Must be 'High', 'Medium', or 'Low'." }
                },
                required: ["role", "reason", "marketDemand"]
              }
            },
            learningRecommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Course name to learn missing skills." },
                  provider: { type: Type.STRING, description: "Platform, e.g. Coursera, Udemy, Google." },
                  skillsTaught: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Missing skills addressed." },
                  difficulty: { type: Type.STRING, description: "Must be 'Beginner', 'Intermediate', or 'Advanced'." },
                  duration: { type: Type.STRING, description: "Estimation, e.g., '14 hours'." }
                },
                required: ["title", "provider", "skillsTaught", "difficulty", "duration"]
              }
            }
          },
          required: ["atsScore", "explainableAI", "feedback", "skillGap", "careerRecommendations", "learningRecommendations"]
        }
      }
    });

    const parsedMatchText = response.text?.trim() || "{}";
    const resultObj = JSON.parse(parsedMatchText);

    // Inject similarity and save match result
    resultObj.atsScore.similarityScore = similarityPercent;
    
    const newMatch: MatchResult = {
      id: `match-${Date.now()}`,
      candidateId: profile.name,
      jobId: jobId,
      candidateName: profile.name,
      jobTitle: job.title,
      atsScore: resultObj.atsScore,
      explainableAI: resultObj.explainableAI,
      feedback: resultObj.feedback,
      skillGap: resultObj.skillGap,
      careerRecommendations: resultObj.careerRecommendations,
      learningRecommendations: resultObj.learningRecommendations,
      parsedProfile: profile,
      matchedAt: new Date().toISOString()
    };

    // Remove any existing match for this exact candidate/job pair and push new one
    matchResults = matchResults.filter(mr => !(mr.candidateId === profile.name && mr.jobId === jobId));
    matchResults.push(newMatch);

    res.json(newMatch);
  } catch (error: any) {
    console.error("Match Analysis failed:", error);
    res.status(500).json({ error: error.message || "Failed to analyze candidate match. Please check your Gemini API key." });
  }
});

// Start server
async function startServer() {
  // Vite setup for developer workflows
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is booting on port ${PORT}`);
  });
}

startServer();
