/**
 * Single source of truth for Vivek Khedekar's portfolio.
 * Update the placeholder URLs in `profile.links` and project `repoUrl`
 * with your actual LinkedIn and GitHub URLs.
 */

window.PORTFOLIO_DATA = {
  profile: {
    name: "Vivek Khedekar",
    firstName: "Vivek",
    lastName: "Khedekar",
    initials: "VK",
    role: "Data Scientist & Data Analyst",
    tagline:
      "I build end-to-end machine learning pipelines, NLP workflows, and RAG-powered AI systems—turning unstructured data and complex business questions into grounded, practical tools.",
    location: "Nagpur, Pune",
    timezone: "Asia/Kolkata",
    availability: "B.Tech AI '27 · Open to Data Scientist & Data Analyst Roles",
    email: "vivekkhedekar007@gmail.com",
    phone: "9607773097",
    links: {
      linkedin: "https://www.linkedin.com/in/vivek-khedekar-5aa1232b4",
      github: "https://github.com/Vivek-hub-567",
    },
    stats: [
      { value: "2", label: "AI & Data Science Internships" },
      { value: "2", label: "LLM & RAG Systems Built" },
      { value: "5", label: "Technical Certifications" },
      { value: "2027", label: "B.Tech in Artificial Intelligence" },
    ],
  },

  experience: [
    {
      id: "graphura",
      role: "Data Scientist & AI Intern",
      type: "Internship",
      company: "Graphura India Pvt Ltd",
      period: "Feb 2026 – Aug 2026",
      location: "Remote",
      summary:
        "Contributing across the full data science lifecycle—from raw SQL extraction and exploratory analysis to Scikit-learn modeling, NLP pipelines, and executive dashboards.",
      highlights: [
        "Built end-to-end data science workflows covering data collection, preprocessing and EDA with Python, Pandas and NumPy.",
        "Developed and deployed classification and regression models with Scikit-learn, contributing to production-level AI solutions.",
        "Built NLP pipelines for text processing, entity extraction and sentiment analysis on real-world business datasets.",
        "Wrote SQL queries for extraction and reporting, and built Power BI and Matplotlib/Seaborn dashboards for stakeholders.",
      ],
      skills: ["Python", "Pandas", "NumPy", "Scikit-learn", "NLP", "SQL", "Power BI"],
    },
    {
      id: "skillected",
      role: "Data Science with AI/ML Trainee Intern",
      type: "Internship",
      company: "SkillEcted",
      period: "Jun 2025 – Dec 2025",
      location: "Hybrid · Nagpur",
      credentialId: "DSCPT321",
      summary:
        "Hands-on industry training focused on real-world data preparation, exploratory insight generation, supervised modeling, and structured stakeholder reporting.",
      highlights: [
        "Cleaned and preprocessed real-world datasets using Pandas and NumPy; ran EDA to generate actionable insights.",
        "Built and evaluated supervised ML models (classification and regression) using Scikit-learn.",
        "Produced reports and documentation on model performance and business insights; earned Certificate of Internship (ID: DSCPT321).",
      ],
      skills: ["Python", "Pandas", "NumPy", "Scikit-learn", "EDA", "Matplotlib"],
    },
  ],

  projects: [
    {
      id: "loan-doc-analyser",
      index: "01",
      title: "Loan-Doc Analyser",
      subtitle: "LLM & RAG Application",
      period: "Jun 2026",
      categories: ["LLM & RAG", "NLP", "Vector DBs"],
      summary:
        "An AI-powered financial document analysis system using LLMs, NLP pipelines, and RAG to parse, classify, and query unstructured loan agreements with context-aware answers.",
      problem:
        "Loan agreements pack eligibility criteria, repayment terms, and risk clauses across dense, unstructured PDFs. Manual review is slow and prone to oversight.",
      approach:
        "Combines NLP parsing and classification with vector embeddings indexed in FAISS / ChromaDB, enabling semantic retrieval and conversational Q&A directly grounded in source clauses.",
      highlights: [
        "Built an AI loan document analysis system using LLMs and RAG to extract and interpret key information from financial documents.",
        "Implemented NLP pipelines to parse, classify and summarize loan agreements, terms and eligibility criteria from unstructured PDFs.",
        "Integrated vector databases (FAISS / ChromaDB) for semantic search and context-aware Q&A, plus a conversational interface that reduces manual review time.",
      ],
      stack: ["Python", "LLMs", "RAG", "FAISS", "ChromaDB", "NLP"],
      repoUrl: "", // Optional: add GitHub repo URL
      pipeline: [
        { step: "01", name: "Ingest", detail: "Unstructured PDFs" },
        { step: "02", name: "Parse & Classify", detail: "NLP Pipeline" },
        { step: "03", name: "Embed & Index", detail: "FAISS / ChromaDB" },
        { step: "04", name: "Retrieve & Answer", detail: "RAG + LLM Q&A" },
      ],
      demo: {
        label: "Loan-Doc Analyser",
        sampleQuery: "What are the eligibility criteria and prepayment penalties in this agreement?",
        stages: [
          {
            title: "PDF Ingestion & Parsing",
            tag: "NLP Pipeline",
            description:
              "Extracts raw text, tables, and section boundaries from unstructured loan agreement PDFs, normalizing clauses into clean chunks.",
            output: "Detected sections: Eligibility Rules · Interest & APR · Fees & Prepayment Terms · Collateral Clauses",
          },
          {
            title: "Clause Classification & Summarization",
            tag: "NLP + LLM",
            description:
              "Classifies each parsed block into financial categories and prepares concise structured summaries alongside source references.",
            output: "Classified chunks tagged with topic labels (Eligibility, Penalties, Covenants) for high-precision lookup.",
          },
          {
            title: "Semantic Vector Indexing",
            tag: "FAISS / ChromaDB",
            description:
              "Encodes query and document chunks into dense vector embeddings and retrieves the most semantically relevant clauses.",
            output: "Top-k matching clauses pulled from FAISS / ChromaDB index using semantic similarity search.",
          },
          {
            title: "Context-Aware RAG Response",
            tag: "Conversational Q&A",
            description:
              "Supplies retrieved agreement passages as grounded context to the LLM so stakeholders receive clear, reviewable answers.",
            output: "Structured answer citing exact eligibility criteria and prepayment clause highlights—reducing manual review time.",
          },
        ],
      },
    },
    {
      id: "ai-memory-engine",
      index: "02",
      title: "AI Memory Engine",
      subtitle: "Generative AI / Conversational Agents",
      period: "Apr 2026 – May 2026",
      categories: ["LLM & RAG", "Vector DBs"],
      summary:
        "A persistent long-term memory module for LLM-based agents that retains cross-session context via FAISS vector search, RAG integration, and compact history summarization.",
      problem:
        "Stateless LLM agents forget user preferences and prior decisions between sessions, while stuffing raw transcripts into context windows wastes tokens and degrades focus.",
      approach:
        "Pairs a summarization layer that compresses past conversations into compact memory snapshots with FAISS embedding retrieval, injecting only the most relevant history via RAG.",
      highlights: [
        "Designed a long-term memory module for LLM-based agents, enabling persistent context retention across sessions.",
        "Used vector embeddings and FAISS similarity search to store and retrieve past interactions, integrated with RAG to improve coherence and personalization.",
        "Built a summarization layer that compresses conversation history into compact memory snapshots, reducing token overhead.",
      ],
      stack: ["Python", "FAISS", "Vector Embeddings", "RAG", "LLMs"],
      repoUrl: "https://github.com/Vivek-hub-567",
      repoLabel: "GitHub",
      pipeline: [
        { step: "01", name: "Capture", detail: "Session Turns" },
        { step: "02", name: "Summarize", detail: "Compact Snapshots" },
        { step: "03", name: "Store & Search", detail: "FAISS Embeddings" },
        { step: "04", name: "Recall", detail: "RAG Injection" },
      ],
      demo: {
        label: "AI Memory Engine",
        sampleQuery: "Resume last week's project discussion using my preferred Python stack.",
        stages: [
          {
            title: "Session Interaction Capture",
            tag: "Agent Runtime",
            description:
              "Captures incoming conversational turns and persists meaningful context across independent user sessions.",
            output: "New turn logged with session metadata for downstream compression and retrieval.",
          },
          {
            title: "Memory Compression Layer",
            tag: "Summarization",
            description:
              "Compresses verbose dialogue transcripts into dense, compact memory snapshots—cutting redundant token overhead.",
            output: "Snapshot stored: user preferences, prior decisions, and active task context condensed cleanly.",
          },
          {
            title: "Embedding & FAISS Similarity Search",
            tag: "Vector Embeddings",
            description:
              "Encodes the current prompt and queries the FAISS index to surface the most relevant historical snapshots across sessions.",
            output: "Highest-similarity past interactions retrieved from persistent FAISS vector store.",
          },
          {
            title: "RAG-Grounded Agent Recall",
            tag: "Coherence & Personalization",
            description:
              "Injects retrieved memory snapshots into the LLM prompt so the agent responds with continuity and personalization.",
            output: "Context-aware reply aligned with past decisions without replaying the entire conversation history.",
          },
        ],
      },
    },
  ],

  skillGroups: [
    {
      id: "programming",
      category: "Programming & Data",
      description: "Core languages and analytical libraries for wrangling, modeling, and reporting.",
      items: ["Python", "Pandas", "NumPy", "Scikit-learn", "Matplotlib", "Seaborn", "SQL"],
    },
    {
      id: "ai-nlp",
      category: "AI & NLP",
      description: "Modern generative AI frameworks, retrieval architectures, and vector search.",
      items: ["LLMs", "RAG", "NLP", "LangChain", "Vector Databases", "Generative AI", "ChatGPT"],
    },
    {
      id: "tools",
      category: "Tools & Platforms",
      description: "Business intelligence, spreadsheet analysis, and shipping ML systems.",
      items: ["Power BI", "Microsoft Excel", "Model Deployment"],
    },
    {
      id: "domains",
      category: "Domains",
      description: "Applied problem areas spanning analytics, ML engineering, and document AI.",
      items: [
        "Data Science",
        "Data Analysis & Visualization",
        "ML Model Development",
        "Document Intelligence",
        "Supply Chain Management",
      ],
    },
    {
      id: "languages",
      category: "Languages",
      description: "Spoken and written fluency.",
      items: ["English", "Hindi", "Marathi"],
    },
    {
      id: "soft-skills",
      category: "Soft Skills",
      description: "How I collaborate with teams and communicate technical outcomes.",
      items: ["Communication", "Teamwork", "Problem-solving", "Documentation & Reporting"],
    },
  ],

  // Cross-references for subtle interactive skill highlighting
  skillLinks: {
    Python: ["graphura", "skillected", "loan-doc-analyser", "ai-memory-engine"],
    Pandas: ["graphura", "skillected"],
    NumPy: ["graphura", "skillected"],
    "Scikit-learn": ["graphura", "skillected"],
    Matplotlib: ["graphura", "skillected"],
    Seaborn: ["graphura"],
    SQL: ["graphura"],
    "Power BI": ["graphura"],
    LLMs: ["loan-doc-analyser", "ai-memory-engine"],
    RAG: ["loan-doc-analyser", "ai-memory-engine"],
    NLP: ["graphura", "loan-doc-analyser"],
    "Vector Databases": ["loan-doc-analyser", "ai-memory-engine"],
    "Generative AI": ["ai-memory-engine", "loan-doc-analyser"],
    "Model Deployment": ["graphura"],
    "Document Intelligence": ["loan-doc-analyser"],
    "ML Model Development": ["graphura", "skillected"],
    "Data Science": ["graphura", "skillected"],
    "Data Analysis & Visualization": ["graphura", "skillected"],
    "Documentation & Reporting": ["skillected", "graphura"],
  },

  education: [
    {
      institution: "Rashtrasant Tukadoji Maharaj Nagpur University (RTMNU)",
      location: "Nagpur",
      degree: "Bachelor of Technology in Artificial Intelligence",
      period: "Sep 2023 – Mar 2027",
      detail: "Relevant Coursework: Machine Learning, Data Structures, AI Algorithms, Statistics, Data Analytics",
      coursework: ["Machine Learning", "Data Structures", "AI Algorithms", "Statistics", "Data Analytics"],
      primary: true,
    },
    {
      institution: "Swargiya Bhaskar Rav Shinge College",
      location: "State Board",
      degree: "HSC (12th), Science",
      period: "2020 – 2021",
      score: "82%",
      primary: false,
    },
    {
      institution: "Deulgaon Raja High School",
      location: "State Board",
      degree: "SSC (10th)",
      period: "2019 – 2020",
      score: "88%",
      primary: false,
    },
  ],

  certifications: [
    {
      title: "AI Fluency Framework & Foundations; AI Fluency for Nonprofits; Claude 101",
      issuer: "Anthropic",
      date: "Jun 2026",
    },
    {
      title: "Generative AI and ChatGPT",
      issuer: "GeeksforGeeks",
      date: "May 2026",
      credentialId: "d191c09cde5f6b9764b9960f05a4e046",
    },
    {
      title: "Data Science with AI/ML",
      issuer: "SkillEcted",
      date: "Jun 2025",
      credentialId: "DSCPT321",
    },
    {
      title: "Python Developer and Machine Learning Certifications",
      issuer: "Skillected",
      date: "Apr 2025",
    },
    {
      title: "SQL Certification",
      issuer: "Geekstar",
      date: "Jun 2024",
    },
  ],
};
