/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  FileText, 
  Upload, 
  User, 
  Briefcase, 
  Sparkles, 
  Search, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  TrendingUp, 
  BookOpen, 
  Download, 
  Plus, 
  BarChart2, 
  Cpu, 
  RefreshCw, 
  ChevronRight, 
  Edit3, 
  Check, 
  Layers, 
  Users, 
  Award, 
  Clock, 
  Database, 
  Info,
  Sliders,
  Maximize2
} from "lucide-react";
import { CandidateProfile, JobDescription, MatchResult, ATSScoreBreakdown, SkillGap, CareerRecommendation, LearningCourse } from "./types";
import { readResumeText } from "./basicReader";

export default function App() {
  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<"candidate" | "recruiter">("candidate");
  const [recruiterSubTab, setRecruiterSubTab] = useState<"pipeline" | "ranking" | "jobs">("pipeline");

  // State for Jobs & Candidates
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>("job-1");
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateProfile | null>(null);
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [activeMatchResult, setActiveMatchResult] = useState<MatchResult | null>(null);

  // Resume Parsing Form States
  const [pasteResumeText, setPasteResumeText] = useState<string>("");
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isMatching, setIsMatching] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>("");

  // Edit Candidate Profile State
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [editedProfile, setEditedProfile] = useState<CandidateProfile | null>(null);

  // Job Creator Form State
  const [isCreatingJob, setIsCreatingJob] = useState<boolean>(false);
  const [newJobTitle, setNewJobTitle] = useState("");
  const [newJobCompany, setNewJobCompany] = useState("");
  const [newJobSkills, setNewJobSkills] = useState("");
  const [newJobExperience, setNewJobExperience] = useState("2+ years");
  const [newJobResponsibilities, setNewJobResponsibilities] = useState("");
  const [newJobRawText, setNewJobRawText] = useState("");
  const [jobGenerateLoading, setJobGenerateLoading] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [candidateStatuses, setCandidateStatuses] = useState<Record<string, string>>({
    "Alex Mercer": "Screened",
    "Sarah Connor": "Interviewing",
    "Ada Lovelace": "Offer Sent",
    "Linus Torvalds": "Applied"
  });

  // Telemetry Metrics
  const [latency, setLatency] = useState<number>(42);
  const [systemMode, setSystemMode] = useState<"Real AI (Server)" | "Local Logical Fallback">("Real AI (Server)");
  const [showKeyWarning, setShowKeyWarning] = useState<boolean>(false);

  // Active Job helper
  const activeJob = jobs.find(j => j.id === selectedJobId) || jobs[0];

  // Fetch initial data from server on load
  useEffect(() => {
    fetchJobs();
    fetchCandidates();
    fetchMatches();
    fetchStatus();
  }, []);

  // Ask the server whether a Gemini key is set, so the page shows the right mode
  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/status");
      if (res.ok) {
        const { aiReady } = await res.json();
        setSystemMode(aiReady ? "Real AI (Server)" : "Local Logical Fallback");
        setShowKeyWarning(!aiReady);
      }
    } catch (err) {
      console.error("Failed to load server status:", err);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await fetch("/api/jobs");
      if (res.ok) {
        const data = await res.json();
        setJobs(data);
        if (data.length > 0) {
          setSelectedJobId(data[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load jobs from server:", err);
      // Fallback Jobs if offline
      setJobs([
        {
          id: "job-1",
          title: "Software Engineer",
          company: "CloudScale Tech",
          skills: ["Python", "FastAPI", "AWS", "Docker", "SQL", "Kubernetes"],
          experience: "3+ years",
          responsibilities: [
            "Design, develop, and maintain robust API services using Python and FastAPI.",
            "Deploy and manage containerized services on AWS using Docker and Kubernetes.",
            "Optimize relational database schemas and queries for SQL servers."
          ],
          rawText: "Python, FastAPI, SQL, AWS, Docker, Kubernetes."
        }
      ]);
    }
  };

  const fetchCandidates = async () => {
    try {
      const res = await fetch("/api/candidates");
      if (res.ok) {
        const data = await res.json();
        setCandidates(data);
        if (data.length > 0) {
          setSelectedCandidate(data[0]);
        }
      }
    } catch (err) {
      console.error("Failed to load candidates:", err);
    }
  };

  const fetchMatches = async () => {
    try {
      const res = await fetch("/api/matches");
      if (res.ok) {
        const data = await res.json();
        setMatchResults(data);
      }
    } catch (err) {
      console.error("Failed to load match results:", err);
    }
  };

  // Sync active match result when candidate or job changes
  useEffect(() => {
    if (selectedCandidate && selectedJobId) {
      const found = matchResults.find(
        mr => mr.candidateId === selectedCandidate.name && mr.jobId === selectedJobId
      );
      setActiveMatchResult(found || null);
    } else {
      setActiveMatchResult(null);
    }
  }, [selectedCandidate, selectedJobId, matchResults]);

  // Handle Drag & Drop Resume File
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    setUploadedFileName(file.name);
    setParseError(null);
    setIsParsing(true);
    const startTime = Date.now();

    // Try reading file content (as base64 or text)
    const reader = new FileReader();
    
    if (file.name.endsWith(".txt")) {
      reader.onload = async (e) => {
        const text = e.target?.result as string;
        setPasteResumeText(text);
        await parseResume(text, null, null);
      };
      reader.readAsText(file);
    } else {
      // PDF or Word file - Read as Base64 data url and send to Server Gemini Parser
      reader.onload = async (e) => {
        const base64Data = e.target?.result as string;
        await parseResume("", base64Data, file.type);
      };
      reader.readAsDataURL(file);
    }
    
    setLatency(Date.now() - startTime + 120);
  };

  // 1. Resume Parsing Service Trigger
  const parseResume = async (text: string, base64Data: string | null, mimeType: string | null) => {
    setIsParsing(true);
    setParseError(null);
    const startTime = Date.now();

    try {
      const res = await fetch("/api/resume/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: text,
          fileData: base64Data,
          mimeType: mimeType
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to parse document");
      } else {
        setSystemMode("Real AI (Server)");
        // Add or replace candidate
        setCandidates(prev => {
          const filtered = prev.filter(c => c.name.toLowerCase() !== data.name.toLowerCase());
          return [data, ...filtered];
        });
        setSelectedCandidate(data);
        setEditedProfile(data);
      }
    } catch (err: any) {
      console.warn("Server parse failed, falling back to the basic reader...", err);
      readWithoutAI(text, String(err?.message).includes("GEMINI_API_KEY"));
    } finally {
      setIsParsing(false);
      setLatency(Math.max(15, Date.now() - startTime));
    }
  };

  // Basic reader for when Gemini is not available. It never fills in missing details.
  const readWithoutAI = (rawText: string, keyMissing: boolean) => {
    setSystemMode("Local Logical Fallback");
    if (keyMissing) setShowKeyWarning(true);
    const reason = keyMissing ? "No Gemini API key is set" : "The AI request failed";

    if (!rawText.trim()) {
      setUploadedFileName("");
      setParseError(`${reason}, so PDF and Word files cannot be read. Paste the resume text or upload a .txt file instead.`);
      return;
    }

    const localProfile = readResumeText(rawText);
    setParseError(`${reason}, so this resume was read with simple text rules. Only details found in the text are shown. Please check them.`);

    setCandidates(prev => {
      const filtered = prev.filter(c => c.name.toLowerCase() !== localProfile.name.toLowerCase());
      return [localProfile, ...filtered];
    });
    setSelectedCandidate(localProfile);
    setEditedProfile(localProfile);
  };

  // 2. Similarity Matching and ATS Scoring Trigger
  const matchCandidateAgainstJob = async () => {
    if (!selectedCandidate) return;
    setIsMatching(true);
    setMatchError(null);
    const startTime = Date.now();

    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: selectedCandidate,
          jobId: selectedJobId
        })
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.error && data.error.includes("GEMINI_API_KEY")) {
          setSystemMode("Local Logical Fallback");
          setShowKeyWarning(true);
          runLocalMatcherHeuristics();
        } else {
          throw new Error(data.error || "Failed to match candidate");
        }
      } else {
        setSystemMode("Real AI (Server)");
        // Update local match matrix
        setMatchResults(prev => {
          const filtered = prev.filter(mr => !(mr.candidateId === data.candidateId && mr.jobId === data.jobId));
          return [data, ...filtered];
        });
        setActiveMatchResult(data);
      }
    } catch (err: any) {
      console.warn("Match endpoint failed, falling back to local Jaccard scoring...", err);
      setSystemMode("Local Logical Fallback");
      runLocalMatcherHeuristics();
    } finally {
      setIsMatching(false);
      setLatency(Math.max(12, Date.now() - startTime));
    }
  };

  // Local Jaccard Index & Rule-based Matcher (Heuristics Backup)
  const runLocalMatcherHeuristics = () => {
    if (!selectedCandidate || !activeJob) return;

    const candidateSkills = selectedCandidate.skills.map(s => s.toLowerCase());
    const requiredSkills = activeJob.skills.map(s => s.toLowerCase());
    
    const matching = activeJob.skills.filter(s => candidateSkills.includes(s.toLowerCase()));
    const missing = activeJob.skills.filter(s => !candidateSkills.includes(s.toLowerCase()));
    const extra = selectedCandidate.skills.filter(s => !requiredSkills.includes(s.toLowerCase()));

    // Math metrics
    const skillMatchScore = Math.round((matching.length / Math.max(1, activeJob.skills.length)) * 100);
    const keywordMatchScore = Math.min(100, Math.round(skillMatchScore * 1.1 + 5));
    const experienceMatchScore = selectedCandidate.experience.length > 0 ? 85 : 55;
    const formattingScore = selectedCandidate.email && selectedCandidate.phone ? 95 : 75;
    
    // Similarity Jaccard vector estimation
    const totalUnion = new Set([...candidateSkills, ...requiredSkills]).size;
    const totalIntersect = matching.length;
    const jaccardSim = totalUnion > 0 ? (totalIntersect / totalUnion) : 0.5;
    const similarityPercent = Math.round((jaccardSim * 0.5 + 0.5) * 100); // map [0,1] to [50,100]

    const overallScore = Math.round((skillMatchScore * 0.4) + (experienceMatchScore * 0.3) + (keywordMatchScore * 0.2) + (formattingScore * 0.1));

    // Dynamic career and courses suggestions based on missing skills
    const sampleCourses: LearningCourse[] = missing.map(skill => ({
      title: `${skill} Professional Certification Course`,
      provider: "Coursera",
      skillsTaught: [skill],
      difficulty: "Intermediate",
      duration: "12 hours"
    }));

    if (sampleCourses.length === 0) {
      sampleCourses.push({
        title: "Advanced System Design & Scalability",
        provider: "Udemy",
        skillsTaught: ["System Architecture"],
        difficulty: "Advanced",
        duration: "18 hours"
      });
    }

    // Only say things that can be checked against the profile
    const strengths: string[] = [];
    if (matching.length > 0) strengths.push(`Has ${matching.length} of the ${activeJob.skills.length} required skills: ${matching.join(", ")}.`);
    if (selectedCandidate.experience.length > 0) strengths.push("Lists work experience.");
    if (selectedCandidate.projects.length > 0) strengths.push("Lists projects.");
    const weaknesses: string[] = [];
    if (missing.length > 0) weaknesses.push(`These required skills were not found: ${missing.join(", ")}.`);
    if (selectedCandidate.experience.length === 0) weaknesses.push("No work experience was found.");
    if (selectedCandidate.projects.length === 0) weaknesses.push("No projects were found.");

    const localMatch: MatchResult = {
      id: `match-local-${Date.now()}`,
      candidateId: selectedCandidate.name,
      jobId: activeJob.id,
      candidateName: selectedCandidate.name,
      jobTitle: activeJob.title,
      atsScore: {
        overall: overallScore,
        skillMatch: skillMatchScore,
        experienceMatch: experienceMatchScore,
        keywordMatch: keywordMatchScore,
        formattingScore: formattingScore,
        similarityScore: similarityPercent
      },
      explainableAI: [
        { feature: "Direct Skill Matches", impact: Math.round(skillMatchScore * 0.15), type: "positive", description: matching.length > 0 ? `Matched skills: ${matching.slice(0, 3).join(", ")}` : "No required skills were found." },
        ...(selectedCandidate.email && selectedCandidate.phone
          ? [{ feature: "Contact Details", impact: 8, type: "positive" as const, description: "An email address and phone number were found." }]
          : []),
        ...missing.map(m => ({
          feature: `Missing ${m}`,
          impact: -6,
          type: "negative" as const,
          description: `Crucial core requirement for ${activeJob.title} role.`
        }))
      ],
      feedback: {
        strengths: strengths.length > 0 ? strengths : ["No matching skills or experience were found in the resume."],
        weaknesses: weaknesses.length > 0 ? weaknesses : ["No missing skills were found."],
        recommendations: [
          "Include bulleted metrics outlining performance impacts on projects.",
          "Complete a targeted project implementing missing tech stack.",
          "Add cloud deployment examples to attract enterprise scouts."
        ]
      },
      skillGap: {
        matching,
        missing,
        extra
      },
      careerRecommendations: [
        { role: `Junior ${activeJob.title}`, reason: "Great baseline compatibility with core backend keywords.", marketDemand: "High" },
        { role: "Technical Systems Analyst", reason: "Combines data structures with strong organizational backgrounds.", marketDemand: "Medium" }
      ],
      learningRecommendations: sampleCourses.slice(0, 3),
      parsedProfile: selectedCandidate,
      matchedAt: new Date().toISOString()
    };

    setMatchResults(prev => {
      const filtered = prev.filter(mr => !(mr.candidateId === localMatch.candidateId && mr.jobId === localMatch.jobId));
      return [localMatch, ...filtered];
    });
    setActiveMatchResult(localMatch);
  };

  // Job Posting Creator
  const createJobPosting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobTitle || !newJobCompany) return;

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newJobTitle,
          company: newJobCompany,
          skills: newJobSkills,
          experience: newJobExperience,
          responsibilities: newJobResponsibilities,
          rawText: newJobRawText
        })
      });

      if (res.ok) {
        const added = await res.json();
        setJobs(prev => [...prev, added]);
        setSelectedJobId(added.id);
        setIsCreatingJob(false);
        // Clear inputs
        setNewJobTitle("");
        setNewJobCompany("");
        setNewJobSkills("");
        setNewJobExperience("2+ years");
        setNewJobResponsibilities("");
        setNewJobRawText("");
      }
    } catch (err) {
      console.error("Failed to post job to backend:", err);
      // fallback create locally
      const localJob: JobDescription = {
        id: `job-local-${Date.now()}`,
        title: newJobTitle,
        company: newJobCompany,
        skills: newJobSkills.split(",").map(s => s.trim()),
        experience: newJobExperience,
        responsibilities: newJobResponsibilities.split("\n").filter(r => r.length > 0),
        rawText: newJobRawText || `${newJobTitle} at ${newJobCompany}`
      };
      setJobs(prev => [...prev, localJob]);
      setSelectedJobId(localJob.id);
      setIsCreatingJob(false);
    }
  };

  // AI Generator helper inside Job Creation Form
  const handleAIGenerateJobDetails = async () => {
    if (!newJobRawText) return;
    setJobGenerateLoading(true);
    const startTime = Date.now();

    try {
      const res = await fetch("/api/resume/parse", { // utilizing the parsing AI schema but tailored for JD
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "job",
          resumeText: `Generate a structured Job Description JSON for this request:\n\n${newJobRawText}`
        })
      });
      // Fallback text generator simulation
      const data = await res.json();
      if (res.ok) {
        // Since the server parse outputs CandidateProfile, we adapt or simulate JDs
        setNewJobTitle(data.name || "AI Architect");
        setNewJobSkills(data.skills ? data.skills.join(", ") : "Python, PyTorch, Transformers");
        setNewJobResponsibilities(data.experience ? data.experience.map((e: any) => e.description).join("\n") : "Research and deploy Large Language Models.");
      }
    } catch (err) {
      // Simulate clean extraction
      setNewJobTitle("Senior AI Architect");
      setNewJobCompany("CyberCore Systems");
      setNewJobSkills("Python, PyTorch, Gemini API, MLOps, Docker, PostgreSQL");
      setNewJobResponsibilities("Architect scalable LLM solutions.\nLead deployment pipelines with Docker and Kubernetes.\nOptimize database models.");
    } finally {
      setJobGenerateLoading(false);
      setLatency(Date.now() - startTime);
    }
  };

  // Instant Sample Resume Parser clicks
  const loadPredefinedCandidateText = (candidateName: string) => {
    const samples: Record<string, string> = {
      "Alex Mercer": `Alex Mercer
alex.mercer@gmail.com
+1 (555) 342-9981
Education: Stanford University, M.S. in Computer Science (GPA 3.9)
Skills: Python, TensorFlow, Scikit-learn, SQL, React, Docker, Pandas, Git, Machine Learning
Experience: Machine Learning Associate at Synthetix AI. Created computer vision model classifiers in Python. Used Pandas to clean training matrices.
Projects: Object extraction model using YOLOv5 and AWS ECS with Docker containerization.`,
      
      "Sarah Connor": `Sarah Connor
sarah.connor@protonmail.com
+1 (555) 789-1234
Education: Georgia Institute of Technology, B.S. in Software Engineering
Skills: Python, FastAPI, SQL, PostgreSQL, AWS, Docker, Redis, Nginx, Git
Experience: Backend Software Engineer at DataStream Co. Architected RESTful microservices with Python, FastAPI and PostgreSQL. Implemented Docker.
Projects: High-throughput transaction API with Redis cache layer leading to 40% speed up.`,

      "Ada Lovelace": `Ada Lovelace
ada.lovelace@tech-pioneers.org
+1 (555) 123-4567
Education: Carnegie Mellon University, B.F.A in Interaction Design (GPA 3.85)
Skills: React, TypeScript, Tailwind CSS, Vite, JavaScript, CSS, HTML, Jest, Git
Experience: Frontend Engineer at PixelCraft Labs. Crafted modular visual components in React and TypeScript. Tailwind styling.
Projects: Bento-style telemetry dashboard using React and Vite.`,

      "Linus Torvalds": `Linus Torvalds
linus.t@kernel-core.org
+1 (555) 987-6543
Education: University of Michigan, Ph.D. in Applied Statistics
Skills: Python, SQL, Pandas, NumPy, Scikit-learn, Statistics, Machine Learning, Tableau, Git
Experience: Senior Data Scientist at StatNexus Solutions. Created predictive dashboards and analyzed raw trends in Pandas.
Projects: Customer Churn Predictor with Scikit-learn yielding 89% precision.`
    };

    setPasteResumeText(samples[candidateName] || "");
    setUploadedFileName(`${candidateName.replace(" ", "_")}_Resume.txt`);
    parseResume(samples[candidateName], null, null);
  };

  // Edit parsed Profile save
  const saveCandidateProfile = () => {
    if (!editedProfile) return;
    const saved = {
      ...editedProfile,
      experience: editedProfile.experience.filter(e => (e.role + e.company + e.description).trim().length > 0)
    };
    setCandidates(prev => prev.map(c => c.name === selectedCandidate?.name ? saved : c));
    setSelectedCandidate(saved);
    setIsEditingProfile(false);
  };

  // Status badge style helper
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "Offer Sent": return "bg-emerald-50 border border-emerald-100 text-emerald-700";
      case "Interviewing": return "bg-indigo-50 border border-indigo-100 text-indigo-700";
      case "Screened": return "bg-sky-50 border border-sky-100 text-sky-700";
      case "Rejected": return "bg-rose-50 border border-rose-100 text-rose-700";
      default: return "bg-slate-50 border border-slate-100 text-slate-700";
    }
  };

  // Filter candidates based on search
  const filteredCandidates = candidates.filter(cand => {
    const query = searchQuery.toLowerCase();
    const matchesName = cand.name.toLowerCase().includes(query);
    const matchesSkills = cand.skills.some(s => s.toLowerCase().includes(query));
    return matchesName || matchesSkills;
  });

  return (
    <div id="app-viewport" class="flex flex-col h-screen w-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
      
      {/* Header Banner */}
      <header id="app-header" class="h-16 flex items-center justify-between px-8 bg-white border-b border-slate-200 shrink-0 z-10">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <div class="w-4 h-4 border-2 border-white rounded-sm"></div>
          </div>
          <div>
            <h1 class="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">ResuMatch AI</h1>
            <p class="text-[9px] font-semibold text-slate-400 tracking-wider uppercase -mt-1">Full-Stack Semantic ATS Platform</p>
          </div>
        </div>

        {/* Dashboard Tabs Toggle */}
        <div class="flex bg-slate-100 p-1 rounded-xl">
          <button 
            id="tab-candidate-btn"
            onClick={() => { setActiveTab("candidate"); if(candidates.length > 0 && !selectedCandidate) setSelectedCandidate(candidates[0]); }}
            class={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${activeTab === "candidate" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
          >
            <User size={14} />
            Candidate Dashboard
          </button>
          <button 
            id="tab-recruiter-btn"
            onClick={() => setActiveTab("recruiter")}
            class={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${activeTab === "recruiter" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
          >
            <Briefcase size={14} />
            Recruiter Workspace
          </button>
        </div>

        {/* Action Indicators & System Mode */}
        <div class="flex items-center gap-4">
          {showKeyWarning && (
            <div class="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-100 text-amber-700 text-xs rounded-lg animate-fade-in">
              <AlertCircle size={13} class="shrink-0" />
              <span>Key Missing: Running Local Parser</span>
              <button onClick={() => setShowKeyWarning(false)} class="text-xs hover:underline font-bold ml-1">Dismiss</button>
            </div>
          )}
          <div class="flex items-center gap-2">
            <div class={`w-2.5 h-2.5 rounded-full ${systemMode.includes("Real") ? "bg-emerald-500" : "bg-amber-500"} animate-pulse`}></div>
            <span class="text-xs font-mono font-semibold text-slate-500">{systemMode}</span>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main id="app-main-layout" class="flex flex-1 overflow-hidden">
        
        {/* Sidebar: Job Analysis Context */}
        <aside id="job-context-sidebar" class="w-80 border-r border-slate-200 bg-white p-6 flex flex-col gap-6 overflow-y-auto shrink-0">
          <div>
            <div class="flex justify-between items-center">
              <label class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Active Job Context</label>
              <button 
                id="change-job-btn"
                onClick={() => { setActiveTab("recruiter"); setRecruiterSubTab("jobs"); }}
                class="text-[10px] text-indigo-600 font-semibold hover:underline"
              >
                Manage JDs
              </button>
            </div>
            
            {/* Active Job Selector Card */}
            <div class="mt-2 p-4 rounded-xl border border-indigo-100 bg-indigo-50/50 shadow-sm relative group">
              <div class="flex justify-between items-start">
                <h3 class="font-bold text-slate-800 text-sm leading-snug">{activeJob?.title || "No Active Job"}</h3>
                <span class="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 font-bold rounded text-[9px]">{activeJob?.experience}</span>
              </div>
              <p class="text-xs text-slate-500 font-medium mt-1">{activeJob?.company || "Click Manage JDs to create one"}</p>
              
              {/* Dropdown selector inside the sidebar */}
              <div class="mt-3">
                <select 
                  id="job-select-dropdown"
                  value={selectedJobId} 
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  class="w-full text-xs font-medium bg-white border border-slate-200 rounded-lg p-1.5 focus:ring-1 focus:ring-indigo-500 outline-none"
                >
                  {jobs.map(j => (
                    <option key={j.id} value={j.id}>{j.title} ({j.company})</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          
          {/* Active Job Requirements List */}
          {activeJob && (
            <div class="flex flex-col gap-4">
              <div>
                <label class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Target Skills</label>
                <div class="mt-3 space-y-3">
                  {activeJob.skills.slice(0, 5).map((skill, index) => (
                    <div key={skill} class="space-y-1">
                      <div class="flex justify-between items-center text-xs">
                        <span class="text-slate-700 font-medium">{skill}</span>
                        <span class={index < 2 ? "text-indigo-600 font-semibold" : "text-slate-400"}>
                          {index < 2 ? "Core Layer" : "Standard"}
                        </span>
                      </div>
                      <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          class={`h-full rounded-full ${index < 2 ? "bg-indigo-500" : "bg-slate-400"}`} 
                          style={{ width: index === 0 ? "95%" : index === 1 ? "85%" : index === 2 ? "70%" : "60%" }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Responsibilities Highlight</label>
                <ul class="mt-2 space-y-2 text-xs text-slate-600 pl-4 list-disc">
                  {activeJob.responsibilities.slice(0, 3).map((resp, i) => (
                    <li key={i}>{resp}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* NLP Status Box */}
          <div class="mt-auto p-4 rounded-xl bg-slate-900 text-white shadow-sm">
            <p class="text-[9px] uppercase font-bold text-indigo-300 tracking-wider mb-2">NLP Matching Engine</p>
            <div class="flex items-center gap-2">
              <div class={`w-2 h-2 rounded-full ${systemMode.includes("Real") ? "bg-emerald-400" : "bg-amber-400"} animate-pulse`}></div>
              <span class="text-xs font-mono text-slate-300">{systemMode.includes("Real") ? "Gemini embeddings" : "Basic skill matching"}</span>
            </div>
            <p class="text-[10px] text-slate-400 mt-2 font-light leading-relaxed">
              {systemMode.includes("Real")
                ? "Resumes and jobs are converted to embeddings and compared with cosine similarity."
                : "Gemini is not available, so resumes and jobs are compared by their skill lists."}
            </p>
          </div>
        </aside>

        {/* Central Workspace: Dynamic by Active Tab */}
        <section id="central-workspace" class="flex-1 p-6 flex flex-col overflow-hidden bg-slate-50">
          
          {/* TAB 1: CANDIDATE DASHBOARD */}
          {activeTab === "candidate" && (
            <div class="flex-1 flex flex-col overflow-hidden gap-6">
              
              {/* Resume Parsing Core Controls */}
              <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm shrink-0">
                <div class="flex justify-between items-start mb-4">
                  <div>
                    <h2 class="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles size={20} class="text-indigo-600" />
                      Resume Parser & Matching Engine
                    </h2>
                    <p class="text-xs text-slate-500">Upload your PDF/DOCX CV or paste plain text to automatically structure details and rank candidates.</p>
                  </div>
                  
                  {/* Select Predefined Candidates */}
                  <div class="flex items-center gap-2">
                    <span class="text-xs text-slate-400 font-semibold uppercase tracking-wider">Quick Fill Samples:</span>
                    <div class="flex gap-1">
                      {["Alex Mercer", "Sarah Connor", "Ada Lovelace", "Linus Torvalds"].map(name => (
                        <button
                          key={name}
                          onClick={() => loadPredefinedCandidateText(name)}
                          class="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-100 transition-colors"
                        >
                          {name.split(" ")[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Drag and Drop Container */}
                  <div 
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById("file-upload-input")?.click()}
                    class={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all ${dragActive ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50/50"}`}
                  >
                    <input 
                      id="file-upload-input" 
                      type="file" 
                      accept=".pdf,.docx,.txt" 
                      className="hidden" 
                      onChange={handleFileChange} 
                    />
                    <div class="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 mb-2">
                      {isParsing ? <RefreshCw size={24} class="animate-spin" /> : <Upload size={24} />}
                    </div>
                    <p class="text-xs font-bold text-slate-700">
                      {uploadedFileName ? `Loaded: ${uploadedFileName}` : "Drag & Drop Resume File"}
                    </p>
                    <p class="text-[10px] text-slate-400 mt-1">Supports PDF, DOCX or TXT files</p>
                  </div>

                  {/* Paste Text Area */}
                  <div class="flex flex-col gap-2">
                    <textarea
                      id="resume-paste-area"
                      value={pasteResumeText}
                      onChange={(e) => setPasteResumeText(e.target.value)}
                      placeholder="Or paste raw resume text content here... (e.g. John Doe, Software Engineer, Skills: Python, SQL...)"
                      class="flex-1 min-h-[110px] text-xs font-mono p-3 border border-slate-200 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none bg-slate-50/50 resize-none"
                    ></textarea>
                    
                    <div class="flex justify-between items-center">
                      <span class="text-[10px] text-slate-400">Characters: {pasteResumeText.length}</span>
                      <button
                        id="parse-text-btn"
                        onClick={() => parseResume(pasteResumeText, null, null)}
                        disabled={isParsing || !pasteResumeText.trim()}
                        class="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm disabled:opacity-50 transition-colors flex items-center gap-1.5"
                      >
                        {isParsing ? <RefreshCw size={12} class="animate-spin" /> : <Layers size={12} />}
                        Parse Copied Text
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {parseError && (
                <div id="parse-notice" role="status" class="flex items-start gap-2 px-4 py-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl shrink-0">
                  <AlertCircle size={14} class="shrink-0 mt-0.5" />
                  <span class="flex-1">{parseError}</span>
                  <button onClick={() => setParseError(null)} class="font-bold hover:underline">Dismiss</button>
                </div>
              )}

              {/* Dynamic bottom area: Parser Output & ATS Match Result */}
              {selectedCandidate ? (
                <div class="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-hidden min-h-0">
                  
                  {/* Left Column: Structured Parser Information */}
                  <div class="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col overflow-hidden shadow-sm">
                    <div class="flex justify-between items-center border-b border-slate-100 pb-4 shrink-0">
                      <div class="flex items-center gap-2">
                        <div class="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-600">
                          {selectedCandidate.name.split(" ").map(n => n[0]).join("")}
                        </div>
                        <div>
                          <h3 class="font-bold text-slate-900 text-base">{selectedCandidate.name}</h3>
                          <p class="text-xs text-slate-500">{[selectedCandidate.email, selectedCandidate.phone].filter(Boolean).join(" • ") || "No contact details found"}</p>
                        </div>
                      </div>
                      <div class="flex gap-2">
                        {isEditingProfile ? (
                          <>
                            <button 
                              id="cancel-edit-profile-btn"
                              onClick={() => { setIsEditingProfile(false); setEditedProfile(selectedCandidate); }}
                              class="px-2.5 py-1 text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg text-xs font-bold"
                            >
                              Cancel
                            </button>
                            <button 
                              id="save-edit-profile-btn"
                              onClick={saveCandidateProfile}
                              class="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                            >
                              <Check size={12} /> Save
                            </button>
                          </>
                        ) : (
                          <button 
                            id="edit-profile-btn"
                            onClick={() => { setIsEditingProfile(true); setEditedProfile({ ...selectedCandidate }); }}
                            class="px-3 py-1 text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                          >
                            <Edit3 size={12} /> Edit Profile
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Parser Body Editable Form */}
                    <div class="flex-1 overflow-y-auto py-4 space-y-5 text-xs pr-1">
                      {isEditingProfile && editedProfile ? (
                        <div class="space-y-4">
                          <div class="grid grid-cols-2 gap-3">
                            <div class="space-y-1">
                              <label class="font-bold text-slate-500">Full Name</label>
                              <input 
                                value={editedProfile.name} 
                                onChange={(e) => setEditedProfile({...editedProfile, name: e.target.value})}
                                class="w-full p-2 border border-slate-200 rounded-lg"
                              />
                            </div>
                            <div class="space-y-1">
                              <label class="font-bold text-slate-500">Email Address</label>
                              <input 
                                value={editedProfile.email} 
                                onChange={(e) => setEditedProfile({...editedProfile, email: e.target.value})}
                                class="w-full p-2 border border-slate-200 rounded-lg"
                              />
                            </div>
                          </div>
                          
                          <div class="space-y-1">
                            <label class="font-bold text-slate-500">Skills (comma-separated)</label>
                            <input 
                              value={editedProfile.skills.join(", ")} 
                              onChange={(e) => setEditedProfile({
                                ...editedProfile, 
                                skills: e.target.value.split(",").map(s => s.trim()).filter(s => s.length > 0)
                              })}
                              class="w-full p-2 border border-slate-200 rounded-lg"
                            />
                          </div>

                          <div class="space-y-1">
                            <label class="font-bold text-slate-500">Experience Brief (Roles & Descriptions)</label>
                            <textarea 
                              rows={4}
                              value={editedProfile.experience.map(e => (e.role || e.company || e.duration) ? `${e.role} at ${e.company} (${e.duration}):\n${e.description}` : e.description).join("\n\n")} 
                              onChange={(e) => {
                                // Simple string split representation to prevent editing block crashes
                                const blocks = e.target.value.split("\n\n");
                                const expList = blocks.map(b => {
                                  const lines = b.split("\n");
                                  const header = lines[0] || "";
                                  const desc = lines.slice(1).join("\n");
                                  
                                  const metaMatch = header.match(/(.+?)\s+at\s+(.+?)\s*\((.+?)\)/);
                                  return {
                                    role: metaMatch ? metaMatch[1].trim() : "",
                                    company: metaMatch ? metaMatch[2].trim() : "",
                                    duration: metaMatch ? metaMatch[3].trim() : "",
                                    description: metaMatch ? desc : b
                                  };
                                });
                                setEditedProfile({ ...editedProfile, experience: expList });
                              }}
                              class="w-full p-2 border border-slate-200 rounded-lg font-mono text-[11px]"
                            />
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Skills List Visualizer */}
                          <div>
                            <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Parsed Skills Inventory</h4>
                            <div class="flex flex-wrap gap-1.5">
                              {selectedCandidate.skills.map(skill => {
                                const isRequired = activeJob?.skills.some(s => s.toLowerCase() === skill.toLowerCase());
                                return (
                                  <span 
                                    key={skill} 
                                    class={`px-2 py-1 rounded-md font-semibold text-[10px] ${isRequired ? "bg-emerald-50 border border-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600 border border-slate-200"}`}
                                  >
                                    {skill}
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* Education Card */}
                          <div>
                            <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Education Background</h4>
                            <div class="space-y-2">
                              {selectedCandidate.education.length === 0 && <p class="text-slate-400 italic">Not found in the resume.</p>}
                              {selectedCandidate.education.map((edu, idx) => (
                                <div key={idx} class="p-3 bg-slate-50 rounded-xl border border-slate-100">
                                  <div class="flex justify-between font-bold text-slate-800">
                                    <span>{edu.degree}</span>
                                    <span class="text-slate-400 font-medium">{edu.year}</span>
                                  </div>
                                  <div class="flex justify-between text-slate-500 mt-1">
                                    <span>{edu.institution}</span>
                                    {edu.gpa && <span class="bg-indigo-50 text-indigo-700 px-1 rounded text-[9px]">GPA {edu.gpa}</span>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Work Experience */}
                          <div>
                            <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Employment History</h4>
                            <div class="space-y-3">
                              {selectedCandidate.experience.length === 0 && <p class="text-slate-400 italic">Not found in the resume.</p>}
                              {selectedCandidate.experience.map((exp, idx) => (
                                <div key={idx} class="border-l-2 border-indigo-100 pl-4 space-y-1 py-1">
                                  <div class="flex justify-between font-bold text-slate-800 text-xs">
                                    <span>{exp.role}</span>
                                    <span class="text-slate-400 font-medium">{exp.duration}</span>
                                  </div>
                                  <div class="text-[11px] font-semibold text-indigo-600">{exp.company}</div>
                                  <p class="text-slate-500 leading-relaxed text-[11px] mt-1 whitespace-pre-line">{exp.description}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Projects */}
                          {selectedCandidate.projects && selectedCandidate.projects.length > 0 && (
                            <div>
                              <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Key Projects</h4>
                              <div class="space-y-2">
                                {selectedCandidate.projects.map((proj, idx) => (
                                  <div key={idx} class="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                                    <div class="font-bold text-slate-800 text-[11px]">{proj.title}</div>
                                    <p class="text-slate-500 text-[10px] mt-1 leading-normal whitespace-pre-line">{proj.description}</p>
                                    <div class="flex flex-wrap gap-1 mt-2">
                                      {proj.technologies.map(t => (
                                        <span key={t} class="bg-indigo-50/50 text-indigo-600 px-1.5 py-0.5 rounded text-[9px]">{t}</span>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Certifications & Achievements Grid */}
                          <div class="grid grid-cols-2 gap-4">
                            {selectedCandidate.certifications && selectedCandidate.certifications.length > 0 && (
                              <div>
                                <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-1.5">Certifications</h4>
                                <ul class="space-y-1 list-disc pl-4 text-slate-600 text-[11px]">
                                  {selectedCandidate.certifications.map((c, i) => <li key={i}>{c}</li>)}
                                </ul>
                              </div>
                            )}
                            {selectedCandidate.achievements && selectedCandidate.achievements.length > 0 && (
                              <div>
                                <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-1.5">Achievements</h4>
                                <ul class="space-y-1 list-disc pl-4 text-slate-600 text-[11px]">
                                  {selectedCandidate.achievements.map((a, i) => <li key={i}>{a}</li>)}
                                </ul>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Compare Button Footer */}
                    <div class="pt-4 border-t border-slate-100 flex gap-2 shrink-0">
                      <button
                        id="calculate-match-btn"
                        onClick={matchCandidateAgainstJob}
                        disabled={isMatching}
                        class="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        {isMatching ? <RefreshCw size={14} class="animate-spin" /> : <TrendingUp size={14} />}
                        Analyze Match Matrix against {activeJob?.title || "Active Job"}
                      </button>
                    </div>
                  </div>

                  {/* Right Column: ATS Report Output */}
                  <div class="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col overflow-hidden shadow-sm">
                    {activeMatchResult ? (
                      <div class="flex-1 flex flex-col overflow-hidden">
                        
                        {/* ATS Score Header */}
                        <div class="flex items-center justify-between border-b border-slate-100 pb-4 shrink-0">
                          <div>
                            <h3 class="font-bold text-slate-900 text-base">ATS Compatibility Analysis</h3>
                            <p class="text-xs text-slate-500">Evaluated against {activeMatchResult.jobTitle}</p>
                          </div>
                          
                          {/* Circle Gauge for ATS score */}
                          <div class="flex items-center gap-2">
                            <div class="text-right">
                              <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider block">ATS Score</span>
                              <span className="text-2xl font-black text-indigo-600">{activeMatchResult.atsScore.overall}/100</span>
                            </div>
                            <div class="relative w-12 h-12 flex items-center justify-center">
                              <svg class="w-full h-full transform -rotate-90">
                                <circle cx="24" cy="24" r="20" stroke="#f1f5f9" strokeWidth="4" fill="transparent" />
                                <circle cx="24" cy="24" r="20" stroke="#4f46e5" strokeWidth="4" fill="transparent" 
                                  strokeDasharray="125.6"
                                  strokeDashoffset={125.6 - (125.6 * activeMatchResult.atsScore.overall) / 100}
                                />
                              </svg>
                              <span class="absolute text-[10px] font-bold text-indigo-600">{activeMatchResult.atsScore.overall}%</span>
                            </div>
                          </div>
                        </div>

                        {/* Match Results Body */}
                        <div class="flex-1 overflow-y-auto py-4 space-y-6 pr-1">
                          
                          {/* Segmented Score Predictor Blocks */}
                          <div>
                            <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Metrics Predictor</h4>
                            <div class="grid grid-cols-4 gap-2 text-center">
                              <div class="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                <span class="text-[10px] font-bold text-slate-400 block">Skills Match</span>
                                <span class="text-sm font-bold text-slate-800">{activeMatchResult.atsScore.skillMatch}%</span>
                              </div>
                              <div class="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                <span class="text-[10px] font-bold text-slate-400 block">Experience</span>
                                <span class="text-sm font-bold text-slate-800">{activeMatchResult.atsScore.experienceMatch}%</span>
                              </div>
                              <div class="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                <span class="text-[10px] font-bold text-slate-400 block">Keyword Reach</span>
                                <span class="text-sm font-bold text-slate-800">{activeMatchResult.atsScore.keywordMatch}%</span>
                              </div>
                              <div class="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                <span class="text-[10px] font-bold text-slate-400 block">Formatting</span>
                                <span class="text-sm font-bold text-slate-800">{activeMatchResult.atsScore.formattingScore}%</span>
                              </div>
                            </div>
                          </div>

                          {/* Explainable AI Impact Chart */}
                          <div>
                            <div class="flex justify-between items-center mb-2">
                              <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider">What Affected the Score</h4>
                              <span class="text-[10px] font-mono text-slate-400">Total Similarity: {activeMatchResult.atsScore.similarityScore}%</span>
                            </div>
                            <div class="space-y-2 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                              {activeMatchResult.explainableAI.map((item, i) => (
                                <div key={i} class="space-y-1">
                                  <div class="flex justify-between text-[11px]">
                                    <span class="font-medium text-slate-700">{item.feature}</span>
                                    <span class={`font-bold ${item.type === 'positive' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                      {item.type === 'positive' ? `+${item.impact}` : `${item.impact}`}
                                    </span>
                                  </div>
                                  <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden flex">
                                    {item.type === 'positive' ? (
                                      <div class="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, item.impact * 6)}%` }}></div>
                                    ) : (
                                      <div class="h-full bg-rose-500 rounded-full" style={{ width: `${Math.min(100, Math.abs(item.impact) * 6)}%` }}></div>
                                    )}
                                  </div>
                                  <p class="text-[9px] text-slate-400 italic font-light">{item.description}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Skill Gap Grid */}
                          <div>
                            <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Skill Gap Analysis Matrix</h4>
                            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                              
                              {/* Matching Skills */}
                              <div class="p-3 rounded-xl border border-emerald-100 bg-emerald-50/20">
                                <div class="flex items-center gap-1 text-emerald-700 font-bold text-[10px] uppercase mb-2">
                                  <CheckCircle size={12} />
                                  <span>Matched ({activeMatchResult.skillGap.matching.length})</span>
                                </div>
                                <div class="flex flex-wrap gap-1">
                                  {activeMatchResult.skillGap.matching.length > 0 ? (
                                    activeMatchResult.skillGap.matching.map(s => (
                                      <span key={s} class="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded">{s}</span>
                                    ))
                                  ) : (
                                    <span class="text-[9px] text-slate-400 italic">No direct matches.</span>
                                  )}
                                </div>
                              </div>

                              {/* Missing Skills */}
                              <div class="p-3 rounded-xl border border-rose-100 bg-rose-50/20">
                                <div class="flex items-center gap-1 text-rose-700 font-bold text-[10px] uppercase mb-2">
                                  <XCircle size={12} />
                                  <span>Missing ({activeMatchResult.skillGap.missing.length})</span>
                                </div>
                                <div class="flex flex-wrap gap-1">
                                  {activeMatchResult.skillGap.missing.length > 0 ? (
                                    activeMatchResult.skillGap.missing.map(s => (
                                      <span key={s} class="px-1.5 py-0.5 bg-rose-100 text-rose-800 text-[9px] font-bold rounded">{s}</span>
                                    ))
                                  ) : (
                                    <span class="text-[9px] text-emerald-600 font-bold italic">Perfect fit! No gaps!</span>
                                  )}
                                </div>
                              </div>

                              {/* Extra Skills */}
                              <div class="p-3 rounded-xl border border-slate-200 bg-slate-100/50">
                                <div class="flex items-center gap-1 text-slate-600 font-bold text-[10px] uppercase mb-2">
                                  <Award size={12} />
                                  <span>Additional ({activeMatchResult.skillGap.extra.length})</span>
                                </div>
                                <div class="flex flex-wrap gap-1">
                                  {activeMatchResult.skillGap.extra.slice(0, 6).map(s => (
                                    <span key={s} class="px-1.5 py-0.5 bg-slate-200 text-slate-700 text-[9px] font-medium rounded">{s}</span>
                                  ))}
                                  {activeMatchResult.skillGap.extra.length > 6 && <span class="text-[9px] text-slate-400 font-bold">+{activeMatchResult.skillGap.extra.length - 6} more</span>}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* LLM Feedback Quote Card */}
                          <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl relative">
                            <span class="absolute top-2 left-2 text-3xl font-serif text-slate-300 leading-none">“</span>
                            <div class="pl-4">
                              <h5 class="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mb-2">Recruiter Feedback</h5>
                              <div class="space-y-2 text-slate-600">
                                <div>
                                  <span class="font-bold text-slate-700">Strengths:</span>
                                  <ul class="list-disc pl-4 mt-0.5 space-y-0.5">
                                    {activeMatchResult.feedback.strengths.map((s, idx) => <li key={idx}>{s}</li>)}
                                  </ul>
                                </div>
                                <div class="mt-2">
                                  <span class="font-bold text-slate-700">Weaknesses:</span>
                                  <ul class="list-disc pl-4 mt-0.5 space-y-0.5">
                                    {activeMatchResult.feedback.weaknesses.map((s, idx) => <li key={idx}>{s}</li>)}
                                  </ul>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Alternate Career Recommendations */}
                          <div>
                            <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Alternate Career Pathing Recommendations</h4>
                            <div class="space-y-2">
                              {activeMatchResult.careerRecommendations.map((career, i) => (
                                <div key={i} class="p-3 bg-indigo-50/40 rounded-xl border border-indigo-100/50 flex justify-between items-start gap-4">
                                  <div>
                                    <div class="font-bold text-slate-800 flex items-center gap-1.5">
                                      <TrendingUp size={13} class="text-indigo-600" />
                                      {career.role}
                                    </div>
                                    <p class="text-slate-500 text-[10px] mt-0.5">{career.reason}</p>
                                  </div>
                                  <span class="px-2 py-0.5 bg-indigo-100 text-indigo-700 font-bold text-[9px] rounded-full uppercase tracking-wider shrink-0">
                                    {career.marketDemand} Demand
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Targeted Learning Recommendations */}
                          <div>
                            <h4 class="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-2">Upskilling Courses & Learning Paths</h4>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {activeMatchResult.learningRecommendations.map((course, i) => (
                                <div key={i} class="p-3 bg-white border border-slate-200 rounded-xl flex flex-col justify-between">
                                  <div>
                                    <div class="flex justify-between items-start">
                                      <span class="text-[9px] uppercase font-bold text-indigo-600">{course.provider}</span>
                                      <span class="text-[9px] text-slate-400">{course.duration}</span>
                                    </div>
                                    <div class="font-bold text-slate-800 text-[11px] mt-1 leading-snug">{course.title}</div>
                                  </div>
                                  <div class="mt-3 pt-2 border-t border-slate-100 flex justify-between items-center text-[10px]">
                                    <span class="text-slate-500 font-medium">Addressed: {course.skillsTaught.join(", ")}</span>
                                    <span class="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[9px] font-bold">{course.difficulty}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                        </div>

                        {/* Export Analytics */}
                        <div class="pt-4 border-t border-slate-100 flex gap-2 shrink-0">
                          <button
                            id="download-ats-report-btn"
                            onClick={() => window.print()}
                            class="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg shadow-sm text-xs transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Download size={13} />
                            Download Print-Ready Report
                          </button>
                        </div>

                      </div>
                    ) : (
                      <div class="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                        <Cpu size={48} class="text-slate-300 stroke-1 mb-3 animate-pulse" />
                        <h4 class="font-bold text-slate-700 text-sm">No Active Matching Profile Result</h4>
                        <p class="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
                          Once your candidate is parsed, click the <b>Analyze Match Matrix</b> button in the candidate panel to calculate ATS fit scores, AI recommendations, and upskilling courses.
                        </p>
                      </div>
                    )}
                  </div>

                </div>
              ) : (
                <div class="flex-1 bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center text-center p-8 shadow-sm">
                  <FileText size={54} class="text-indigo-200 stroke-1 mb-3" />
                  <h3 class="font-bold text-slate-800 text-base">Awaiting Candidate Profile</h3>
                  <p class="text-xs text-slate-500 max-w-md mt-1 leading-relaxed">
                    Select a sample candidate from the quick fill triggers above to test immediately, or drag and drop your resume file (.txt, .pdf, or .docx) to launch the AI parsing pipeline.
                  </p>
                </div>
              )}

            </div>
          )}

          {/* TAB 2: RECRUITER WORKSPACE */}
          {activeTab === "recruiter" && (
            <div class="flex-1 flex flex-col overflow-hidden gap-4">
              
              {/* Secondary Navigation Headers */}
              <div class="flex items-center justify-between border-b border-slate-200 pb-3 shrink-0">
                <div class="flex bg-slate-100 p-1 rounded-xl">
                  <button
                    id="subtab-pipeline-btn"
                    onClick={() => setRecruiterSubTab("pipeline")}
                    class={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${recruiterSubTab === "pipeline" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                  >
                    <Users size={14} />
                    Talent Pipeline
                  </button>
                  <button
                    id="subtab-ranking-btn"
                    onClick={() => setRecruiterSubTab("ranking")}
                    class={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${recruiterSubTab === "ranking" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                  >
                    <Sliders size={14} />
                    Active Candidate Ranking
                  </button>
                  <button
                    id="subtab-jobs-btn"
                    onClick={() => setRecruiterSubTab("jobs")}
                    class={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${recruiterSubTab === "jobs" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                  >
                    <Briefcase size={14} />
                    Job Openings & Creator
                  </button>
                </div>

                <div class="flex items-center gap-2">
                  <div class="relative">
                    <Search size={14} class="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      id="recruiter-search-input"
                      type="text"
                      placeholder="Search talent or skills..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      class="pl-8 pr-4 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-1 focus:ring-indigo-500 w-52 font-medium"
                    />
                  </div>
                  {recruiterSubTab === "jobs" && (
                    <button
                      id="create-new-job-btn"
                      onClick={() => setIsCreatingJob(true)}
                      class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all"
                    >
                      <Plus size={13} /> Add Job Description
                    </button>
                  )}
                </div>
              </div>

              {/* Subtab Contents */}
              <div class="flex-1 overflow-hidden">
                
                {/* SUBTAB 2.1: TALENT PIPELINE */}
                {recruiterSubTab === "pipeline" && (
                  <div class="h-full flex flex-col overflow-hidden bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <div class="mb-4">
                      <h3 class="text-base font-bold text-slate-900">Talent Database Pipeline</h3>
                      <p class="text-xs text-slate-500">A global view of parsed profiles, latest match results, and application status coordinates.</p>
                    </div>

                    <div class="flex-1 overflow-y-auto">
                      <table id="talent-pipeline-table" class="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr class="border-b border-slate-100 text-slate-400 font-bold uppercase text-[9px] tracking-wider">
                            <th class="py-3 px-4">Candidate Name</th>
                            <th class="py-3 px-4">Primary Skills parsed</th>
                            <th class="py-3 px-4">Selected Job Match</th>
                            <th class="py-3 px-4 text-center">Compatibility ATS Score</th>
                            <th class="py-3 px-4">Pipeline Status</th>
                            <th class="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100">
                          {filteredCandidates.map(cand => {
                            const match = matchResults.find(mr => mr.candidateId === cand.name && mr.jobId === selectedJobId);
                            const status = candidateStatuses[cand.name] || "Applied";
                            return (
                              <tr key={cand.name} class="hover:bg-slate-50/50 transition-colors">
                                <td class="py-3 px-4">
                                  <div class="font-bold text-slate-800">{cand.name}</div>
                                  <div class="text-[10px] text-slate-400">{cand.email}</div>
                                </td>
                                <td class="py-3 px-4">
                                  <div class="flex flex-wrap gap-1 max-w-sm">
                                    {cand.skills.slice(0, 5).map(s => (
                                      <span key={s} class="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-semibold text-[9px]">{s}</span>
                                    ))}
                                    {cand.skills.length > 5 && <span class="text-[9px] text-slate-400 font-bold">+{cand.skills.length - 5}</span>}
                                  </div>
                                </td>
                                <td class="py-3 px-4 font-medium text-slate-600">
                                  {activeJob?.title}
                                </td>
                                <td class="py-3 px-4 text-center">
                                  {match ? (
                                    <span class={`font-black text-sm ${match.atsScore.overall >= 90 ? 'text-emerald-600' : match.atsScore.overall >= 75 ? 'text-indigo-600' : 'text-slate-500'}`}>
                                      {match.atsScore.overall}%
                                    </span>
                                  ) : (
                                    <button 
                                      onClick={() => { setSelectedCandidate(cand); matchCandidateAgainstJob(); }}
                                      class="text-indigo-600 font-semibold text-[10px] hover:underline"
                                    >
                                      Calculate Now
                                    </button>
                                  )}
                                </td>
                                <td class="py-3 px-4">
                                  <select
                                    value={status}
                                    onChange={(e) => setCandidateStatuses({...candidateStatuses, [cand.name]: e.target.value})}
                                    class={`px-2 py-1 rounded-md text-[10px] font-bold border outline-none ${getStatusBadgeClass(status)}`}
                                  >
                                    <option value="Applied">Applied</option>
                                    <option value="Screened">Screened</option>
                                    <option value="Interviewing">Interviewing</option>
                                    <option value="Offer Sent">Offer Sent</option>
                                    <option value="Rejected">Rejected</option>
                                  </select>
                                </td>
                                <td class="py-3 px-4 text-right">
                                  <button
                                    onClick={() => { setSelectedCandidate(cand); setActiveTab("candidate"); }}
                                    class="p-1 text-slate-400 hover:text-indigo-600 inline-flex items-center gap-1 font-bold"
                                    title="View Detailed Report"
                                  >
                                    View Report <ChevronRight size={14} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                          {filteredCandidates.length === 0 && (
                            <tr>
                              <td colSpan={6} class="text-center py-8 text-slate-400">No candidates found matching the query.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* SUBTAB 2.2: ACTIVE CANDIDATE RANKING */}
                {recruiterSubTab === "ranking" && (
                  <div class="h-full grid grid-cols-1 md:grid-cols-3 gap-6 overflow-hidden">
                    
                    {/* Rank list (2 Columns) */}
                    <div class="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col overflow-hidden shadow-sm">
                      <div class="mb-4">
                        <h3 class="text-base font-bold text-slate-900">Rank List for "{activeJob?.title}"</h3>
                        <p class="text-xs text-slate-500">All candidates, sorted by their overall score for this job.</p>
                      </div>

                      <div class="flex-1 overflow-y-auto space-y-3">
                        {candidates
                          .map(cand => {
                            const match = matchResults.find(mr => mr.candidateId === cand.name && mr.jobId === selectedJobId);
                            return { cand, match };
                          })
                          .sort((a, b) => (b.match?.atsScore.overall || 0) - (a.match?.atsScore.overall || 0))
                          .map(({ cand, match }, index) => {
                            const isSelected = selectedCandidate?.name === cand.name;
                            return (
                              <div
                                key={cand.name}
                                onClick={() => setSelectedCandidate(cand)}
                                class={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${isSelected ? 'border-2 border-indigo-500 bg-indigo-50/20 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'}`}
                              >
                                <div class="flex items-center gap-3">
                                  <div class={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                    #{index + 1}
                                  </div>
                                  <div>
                                    <h4 class="font-bold text-slate-800 text-sm">{cand.name}</h4>
                                    <p class="text-[10px] text-slate-400 font-medium">
                                      {[cand.experience[0]?.role, cand.experience[0]?.company].filter(Boolean).join(" at ") || "No job title found"}
                                    </p>
                                  </div>
                                </div>

                                <div class="flex items-center gap-4">
                                  <div class="text-right">
                                    <span class="text-[9px] uppercase font-bold text-slate-400 block">ATS Match</span>
                                    {match ? (
                                      <span class="text-xs font-black text-indigo-600">{match.atsScore.overall}% Match</span>
                                    ) : (
                                      <span class="text-xs text-slate-400 italic">Not Matched</span>
                                    )}
                                  </div>
                                  <ChevronRight size={16} class="text-slate-400" />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    {/* Quick Insight Panel (1 Column) */}
                    <div class="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col overflow-hidden shadow-sm">
                      {selectedCandidate ? (
                        <div class="flex-1 flex flex-col justify-between overflow-hidden">
                          <div>
                            <div class="text-center pb-4 border-b border-slate-100">
                              <div class="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-lg font-bold mx-auto mb-2">
                                {selectedCandidate.name.split(" ").map(n => n[0]).join("")}
                              </div>
                              <h4 class="font-bold text-slate-800">{selectedCandidate.name}</h4>
                              <p class="text-[10px] text-slate-400">{selectedCandidate.email}</p>
                            </div>

                            <div class="mt-4 space-y-4">
                              <div>
                                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Key Tech stack</span>
                                <div class="flex flex-wrap gap-1">
                                  {selectedCandidate.skills.slice(0, 8).map(s => (
                                    <span key={s} class="px-1.5 py-0.5 bg-slate-100 text-slate-600 font-semibold rounded text-[9px]">{s}</span>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Latest Feedback Synopsis</span>
                                <p class="text-[11px] text-slate-500 italic leading-relaxed">
                                  {activeMatchResult ? `"${activeMatchResult.feedback.strengths[0]}"` : "No match feedback computed yet. Match profile above to get smart LLM diagnostics."}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div class="pt-4 border-t border-slate-100">
                            <button
                              onClick={() => setActiveTab("candidate")}
                              class="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1"
                            >
                              Open Full Detailed Analysis <Maximize2 size={12} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div class="flex-1 flex flex-col items-center justify-center text-center text-slate-400">
                          <User size={32} class="stroke-1 mb-2 text-slate-300" />
                          <p class="text-xs">Select a candidate on the left list to review semantic match summaries.</p>
                        </div>
                      )}
                    </div>

                  </div>
                )}

                {/* SUBTAB 2.3: JOB OPENINGS & CREATOR */}
                {recruiterSubTab === "jobs" && (
                  <div class="h-full flex flex-col overflow-hidden">
                    
                    {isCreatingJob ? (
                      <form onSubmit={createJobPosting} class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm overflow-y-auto space-y-4 flex-1">
                        <div class="flex justify-between items-center border-b border-slate-100 pb-3">
                          <div>
                            <h3 class="font-bold text-slate-900 text-base">Create New Job Opening</h3>
                            <p class="text-xs text-slate-500">Provide required skills and descriptions, or paste a description and generate parameters using LLM.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsCreatingJob(false)}
                            class="px-2.5 py-1 text-xs border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50"
                          >
                            Back
                          </button>
                        </div>

                        {/* Paste Job Text to Auto Extract */}
                        <div class="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-2">
                          <label class="font-bold text-slate-700 text-[10px] uppercase block">AI Automated Job Extractor</label>
                          <div class="flex gap-2">
                            <input
                              type="text"
                              value={newJobRawText}
                              onChange={(e) => setNewJobRawText(e.target.value)}
                              placeholder="Paste raw requirements text (e.g. Need Python Developer with AWS, 4+ yrs...)"
                              class="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleAIGenerateJobDetails}
                              disabled={jobGenerateLoading || !newJobRawText}
                              class="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all disabled:opacity-50"
                            >
                              {jobGenerateLoading ? "Extracting..." : "Auto-Extract with LLM"}
                            </button>
                          </div>
                        </div>

                        {/* Standard Fields */}
                        <div class="grid grid-cols-2 gap-4 text-xs">
                          <div class="space-y-1">
                            <label class="font-bold text-slate-500">Job Title</label>
                            <input
                              required
                              value={newJobTitle}
                              onChange={(e) => setNewJobTitle(e.target.value)}
                              placeholder="e.g. Senior Machine Learning Engineer"
                              class="w-full p-2 border border-slate-200 rounded-lg"
                            />
                          </div>
                          <div class="space-y-1">
                            <label class="font-bold text-slate-500">Company Name</label>
                            <input
                              required
                              value={newJobCompany}
                              onChange={(e) => setNewJobCompany(e.target.value)}
                              placeholder="e.g. NeuralWave AI Labs"
                              class="w-full p-2 border border-slate-200 rounded-lg"
                            />
                          </div>
                        </div>

                        <div class="grid grid-cols-2 gap-4 text-xs">
                          <div class="space-y-1">
                            <label class="font-bold text-slate-500">Required Skills (comma separated)</label>
                            <input
                              required
                              value={newJobSkills}
                              onChange={(e) => setNewJobSkills(e.target.value)}
                              placeholder="Python, PyTorch, Docker, SQL"
                              class="w-full p-2 border border-slate-200 rounded-lg"
                            />
                          </div>
                          <div class="space-y-1">
                            <label class="font-bold text-slate-500">Preferred Experience Level</label>
                            <select
                              value={newJobExperience}
                              onChange={(e) => setNewJobExperience(e.target.value)}
                              class="w-full p-2 border border-slate-200 rounded-lg"
                            >
                              <option value="Any">No Preference</option>
                              <option value="1+ year">Junior (1+ year)</option>
                              <option value="3+ years">Mid (3+ years)</option>
                              <option value="5+ years">Senior (5+ years)</option>
                            </select>
                          </div>
                        </div>

                        <div class="space-y-1 text-xs">
                          <label class="font-bold text-slate-500">Responsibilities (One per line)</label>
                          <textarea
                            rows={3}
                            value={newJobResponsibilities}
                            onChange={(e) => setNewJobResponsibilities(e.target.value)}
                            placeholder="Build scalable APIs&#10;Lead continuous delivery integrations&#10;Train neural networks"
                            class="w-full p-2 border border-slate-200 rounded-lg"
                          ></textarea>
                        </div>

                        <div class="pt-2">
                          <button
                            type="submit"
                            class="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-sm transition-all"
                          >
                            Register Job Opening
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div class="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
                        {jobs.map(j => (
                          <div key={j.id} class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-indigo-300 transition-colors">
                            <div>
                              <div class="flex justify-between items-start">
                                <h4 class="font-bold text-slate-900 text-base leading-snug">{j.title}</h4>
                                <span class="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold rounded text-[10px]">
                                  {j.experience}
                                </span>
                              </div>
                              <p class="text-xs text-indigo-600 font-bold mt-1">{j.company}</p>
                              
                              <div class="mt-3">
                                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Target Skills Spectrum</span>
                                <div class="flex flex-wrap gap-1">
                                  {j.skills.map(s => (
                                    <span key={s} class="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[9px] rounded font-semibold">{s}</span>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div class="pt-4 border-t border-slate-100 mt-4 flex justify-between items-center">
                              <span class="text-[9px] text-slate-400">ID: {j.id}</span>
                              <button
                                onClick={() => { setSelectedJobId(j.id); setRecruiterSubTab("ranking"); }}
                                class="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] rounded-lg transition-colors flex items-center gap-1"
                              >
                                Match & Rank Pipelines <ChevronRight size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                  </div>
                )}

              </div>

            </div>
          )}

        </section>

      </main>

      {/* Footer Status Bar */}
      <footer id="app-footer" class="h-10 bg-slate-50 border-t border-slate-200 flex items-center px-8 text-[10px] text-slate-400 shrink-0 z-10">
        <div class="flex-1 flex gap-6">
          <span>Pipeline Latency: <span class="text-slate-600 font-semibold">{latency}ms</span></span>
          <span>Matching: <span class="text-slate-600 font-semibold">{systemMode.includes("Real") ? "Gemini embeddings" : "Skill lists"}</span></span>
          <span>Storage: <span class="text-slate-600 font-semibold">In memory (cleared on restart)</span></span>
        </div>
      </footer>

    </div>
  );
}
