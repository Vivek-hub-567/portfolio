(function () {
  "use strict";

  const data = window.PORTFOLIO_DATA;
  if (!data) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let toastTimer = null;
  let lastFocusedEl = null;
  let activeProjectFilter = "All";
  let activeExplorerProjectId = data.projects[0]?.id || "";
  let activeExplorerStage = 0;
  let explorerTimer = null;
  let activeSkill = null;
  let activeLabTab = "sql";
  let activeMilestoneIdx = 0;
  let cmdSelectedIdx = 0;

  /* ---------------- Helpers ---------------- */
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  async function copyText(text, label = "Copied to clipboard") {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      showToast(label);
    } catch {
      showToast(`Copy manually: ${text}`);
    }
  }

  function wireExternalLink(el, url, name) {
    if (!el) return;
    if (url && /^https?:\/\//i.test(url)) {
      el.href = url;
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    } else {
      el.href = "#";
      el.addEventListener("click", (e) => {
        e.preventDefault();
        showToast(`Add your ${name} URL in data.js to enable this link.`);
      });
    }
  }

  function triggerResumeDownload() {
    const a = document.createElement("a");
    a.href = "assets/Vivek_Khedekar_Resume.pdf";
    a.download = "Vivek_Khedekar_Resume.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast("Downloading Vivek_Khedekar_Resume.pdf...");
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("vk-theme", next);
    } catch {}
    showToast(next === "dark" ? "Switched to dark theme" : "Switched to bright theme");
    if (activeLabTab === "vector") computeSimilarity();
  }

  /* ---------------- Theme & Scroll Progress ---------------- */
  function initThemeAndProgress() {
    $("#theme-toggle")?.addEventListener("click", toggleTheme);

    ["#header-download-cv", "#hero-download-cv", "#contact-download-cv"].forEach((sel) => {
      $(sel)?.addEventListener("click", () => {
        showToast("Downloading Vivek_Khedekar_Resume.pdf...");
      });
    });

    const bar = $("#scroll-progress");
    const updateProgress = () => {
      if (!bar) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
      bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
  }

  /* ---------------- Hero, Portrait Tilt & Clock ---------------- */
  function renderHero() {
    const { profile } = data;
    const tagline = $("#hero-tagline");
    if (tagline) tagline.textContent = profile.tagline;

    const availability = $("#hero-availability span:last-child");
    if (availability) availability.textContent = profile.availability;

    wireExternalLink($("#hero-linkedin"), profile.links.linkedin, "LinkedIn");
    wireExternalLink($("#hero-github"), profile.links.github, "GitHub");
    wireExternalLink($("#contact-linkedin"), profile.links.linkedin, "LinkedIn");
    wireExternalLink($("#contact-github"), profile.links.github, "GitHub");

    $("#copy-email-hero")?.addEventListener("click", () =>
      copyText(profile.email, `Email copied: ${profile.email}`)
    );

    const statStrip = $("#stat-strip");
    if (statStrip) {
      statStrip.innerHTML = profile.stats
        .map(
          (s) => `
          <div class="stat-item">
            <span class="stat-value">${escapeHtml(s.value)}</span>
            <span class="stat-label">${escapeHtml(s.label)}</span>
          </div>`
        )
        .join("");
    }

    // Subtle 3D tilt on portrait card
    const card = $("#portrait-card");
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (card && !reduceMotion) {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "rotateY(0deg) rotateX(0deg)";
      });
    }
  }

  function initClock() {
    const update = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-IN", {
          timeZone: data.profile.timezone || "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(new Date());
        const heroClock = $("#hero-clock");
        const contactClock = $("#contact-clock");
        if (heroClock) heroClock.textContent = `${formatted.toUpperCase()} IST`;
        if (contactClock) contactClock.textContent = `${formatted.toUpperCase()} IST`;
      } catch {}
    };
    update();
    setInterval(update, 30000);
  }

  /* ==========================================================================
     DATA LAB: SQL Console + Live TF-IDF Vector Lab + Timeline & Coverage
     ========================================================================== */
  function buildSqlTables() {
    return {
      experience: data.experience.map((e) => ({
        role: e.role,
        company: e.company,
        period: e.period,
        location: e.location,
        skills: e.skills.join(", "),
        credential: e.credentialId || "—",
      })),
      projects: data.projects.map((p) => ({
        title: p.title,
        category: p.subtitle,
        period: p.period,
        stack: p.stack.join(", "),
        summary: p.summary,
      })),
      skills: data.skillGroups.flatMap((g) =>
        g.items.map((item) => ({
          skill: item,
          category: g.category,
          used_in: (data.skillLinks[item] || []).length
            ? data.skillLinks[item].join(", ")
            : "core toolkit",
        }))
      ),
      certifications: data.certifications.map((c) => ({
        title: c.title,
        issuer: c.issuer,
        date: c.date,
        credential_id: c.credentialId || "—",
      })),
      education: data.education.map((ed) => ({
        degree: ed.degree,
        institution: ed.institution,
        period: ed.period,
        location: ed.location,
        score: ed.score || "In progress",
      })),
    };
  }

  const SQL_PRESETS = [
    { label: "All Projects", q: "SELECT title, category, period, stack FROM projects;" },
    { label: "All Internships", q: "SELECT role, company, period, location FROM experience;" },
    { label: "Search: FAISS", q: "SELECT title, stack FROM projects WHERE stack LIKE 'FAISS';" },
    { label: "AI & NLP Skills", q: "SELECT skill, used_in FROM skills WHERE category LIKE 'AI & NLP';" },
    { label: "Certs w/ IDs", q: "SELECT title, issuer, date, credential_id FROM certifications WHERE credential_id LIKE 'D';" },
    { label: "Education", q: "SELECT degree, institution, period, score FROM education;" },
  ];

  function runSqlQuery(rawQuery) {
    const start = performance.now();
    const tables = buildSqlTables();
    const metaEl = $("#sql-exec-meta");
    const outEl = $("#sql-output");
    if (!outEl) return;

    const clean = rawQuery.trim().replace(/;+\s*$/, "");
    const match = clean.match(
      /^SELECT\s+(.+?)\s+FROM\s+([a-z_]+)(?:\s+WHERE\s+([a-z_*]+)\s+(LIKE|=)\s+['"]([^'"]+)['"])?(?:\s+ORDER\s+BY\s+([a-z_]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i
    );

    if (!match) {
      outEl.innerHTML = `<div class="sql-empty font-mono">Syntax hint: Try <code>SELECT * FROM projects;</code> or <code>SELECT title, stack FROM projects WHERE stack LIKE 'FAISS';</code><br/>Available tables: <code>${Object.keys(tables).join("</code>, <code>")}</code></div>`;
      if (metaEl) metaEl.textContent = "parse hint";
      return;
    }

    const [, selectRaw, tableRaw, whereColRaw, whereOpRaw, whereValRaw, orderColRaw, orderDirRaw, limitRaw] = match;
    const tableName = tableRaw.toLowerCase();
    if (!tables[tableName]) {
      outEl.innerHTML = `<div class="sql-empty font-mono">Unknown table <strong>${escapeHtml(tableRaw)}</strong>. Available: <code>${Object.keys(tables).join("</code>, <code>")}</code></div>`;
      if (metaEl) metaEl.textContent = "error";
      return;
    }

    let rows = [...tables[tableName]];
    const allCols = Object.keys(rows[0] || {});

    if (whereColRaw && whereValRaw) {
      const col = whereColRaw.toLowerCase();
      const needle = whereValRaw.toLowerCase();
      const isLike = whereOpRaw.toUpperCase() === "LIKE";
      rows = rows.filter((r) => {
        if (col === "*") {
          return Object.values(r).some((v) => String(v).toLowerCase().includes(needle));
        }
        if (!(col in r)) return false;
        const hay = String(r[col]).toLowerCase();
        return isLike ? hay.includes(needle) : hay === needle;
      });
    }

    if (orderColRaw) {
      const col = orderColRaw.toLowerCase();
      const desc = (orderDirRaw || "ASC").toUpperCase() === "DESC";
      if (allCols.includes(col)) {
        rows.sort((a, b) => {
          const av = String(a[col] ?? "").toLowerCase();
          const bv = String(b[col] ?? "").toLowerCase();
          return desc ? bv.localeCompare(av) : av.localeCompare(bv);
        });
      }
    }

    if (limitRaw) {
      rows = rows.slice(0, Math.max(0, Number(limitRaw)));
    }

    const cols =
      selectRaw.trim() === "*"
        ? allCols
        : selectRaw
            .split(",")
            .map((c) => c.trim().toLowerCase())
            .filter((c) => allCols.includes(c));

    const elapsed = (performance.now() - start).toFixed(2);
    if (metaEl) metaEl.textContent = `${rows.length} row(s) · ${elapsed} ms`;

    if (!cols.length) {
      outEl.innerHTML = `<div class="sql-empty font-mono">No matching columns. Valid columns for <code>${tableName}</code>: <code>${allCols.join(", ")}</code></div>`;
      return;
    }

    if (!rows.length) {
      outEl.innerHTML = `<div class="sql-empty font-mono">0 rows returned for that filter. Try broadening your WHERE clause.</div>`;
      return;
    }

    outEl.innerHTML = `
      <div class="sql-table-wrap">
        <table class="sql-table">
          <thead>
            <tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) =>
                  `<tr>${cols.map((c) => `<td>${escapeHtml(r[c])}</td>`).join("")}</tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function initSqlConsole() {
    const presetsEl = $("#sql-presets");
    const inputEl = $("#sql-input");
    if (!presetsEl || !inputEl) return;

    presetsEl.innerHTML = SQL_PRESETS.map(
      (p, i) => `<button type="button" class="preset-chip" data-sql-preset="${i}">${escapeHtml(p.label)}</button>`
    ).join("");

    $$("[data-sql-preset]", presetsEl).forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = SQL_PRESETS[Number(btn.dataset.sqlPreset)].q;
        inputEl.value = q;
        runSqlQuery(q);
      });
    });

    $("#sql-run-btn")?.addEventListener("click", () => runSqlQuery(inputEl.value));
    inputEl.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runSqlQuery(inputEl.value);
      }
    });

    runSqlQuery(inputEl.value);
  }

  /* ---- Tab 2: Live TF-IDF Cosine Similarity Vector Lab ---- */
  const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "by", "for", "from", "in", "into",
    "is", "it", "of", "on", "or", "that", "the", "this", "to", "using", "with",
  ]);

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9+]+/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
  }

  function buildCorpus() {
    return [
      {
        id: "loan-doc-analyser",
        title: "Loan-Doc Analyser",
        kind: "Project",
        x: 0.24,
        y: 0.28,
        text: "Loan-Doc Analyser LLM RAG financial documents PDFs parse classify summarize loan agreements terms eligibility criteria FAISS ChromaDB vector databases semantic search Q&A conversational NLP Python",
      },
      {
        id: "ai-memory-engine",
        title: "AI Memory Engine",
        kind: "Project",
        x: 0.72,
        y: 0.25,
        text: "AI Memory Engine generative AI conversational agents long-term memory module persistent context retention sessions vector embeddings FAISS similarity search RAG coherence personalization summarization snapshots token overhead Python LLMs",
      },
      {
        id: "graphura",
        title: "Graphura India Pvt Ltd",
        kind: "Internship",
        x: 0.28,
        y: 0.73,
        text: "Data Scientist AI Intern Graphura end-to-end data science workflows collection preprocessing EDA Python Pandas NumPy classification regression Scikit-learn production NLP entity extraction sentiment analysis SQL reporting Power BI Matplotlib Seaborn dashboards stakeholders",
      },
      {
        id: "skillected",
        title: "SkillEcted Trainee",
        kind: "Internship",
        x: 0.74,
        y: 0.72,
        text: "Data Science AI ML Trainee Intern SkillEcted cleaned preprocessed real-world datasets Pandas NumPy EDA actionable insights supervised ML models classification regression Scikit-learn reports documentation DSCPT321 Matplotlib",
      },
      {
        id: "rtmnu",
        title: "B.Tech AI — RTMNU",
        kind: "Education",
        x: 0.52,
        y: 0.52,
        text: "Rashtrasant Tukadoji Maharaj Nagpur University RTMNU Bachelor Technology Artificial Intelligence Machine Learning Data Structures AI Algorithms Statistics Data Analytics",
      },
      {
        id: "certs",
        title: "Certifications",
        kind: "Credentials",
        x: 0.5,
        y: 0.17,
        text: "Anthropic AI Fluency Claude 101 GeeksforGeeks Generative AI ChatGPT SkillEcted Python Developer Machine Learning Geekstar SQL Certification",
      },
    ];
  }

  const VEC_PRESETS = [
    "loan agreement eligibility PDFs using RAG and FAISS",
    "persistent long-term memory for conversational agents",
    "SQL extraction Power BI stakeholder dashboards",
    "Anthropic Claude and Generative AI certifications",
  ];

  function computeSimilarity() {
    const input = $("#vec-query");
    const resultsEl = $("#vec-results");
    const topScoreEl = $("#vec-top-score");
    const canvas = $("#sim-scatter");
    if (!input || !resultsEl || !canvas) return;

    const corpus = buildCorpus();
    const docTokens = corpus.map((d) => tokenize(d.text));
    const qTokens = tokenize(input.value);

    // Compute IDF over corpus
    const df = {};
    docTokens.forEach((tokens) => {
      new Set(tokens).forEach((t) => {
        df[t] = (df[t] || 0) + 1;
      });
    });

    const idf = (t) => Math.log((corpus.length + 1) / ((df[t] || 0) + 1)) + 1;

    function tfidfMap(tokens) {
      const counts = {};
      tokens.forEach((t) => (counts[t] = (counts[t] || 0) + 1));
      const vec = {};
      Object.entries(counts).forEach(([t, c]) => {
        vec[t] = c * idf(t);
      });
      return vec;
    }

    const qVec = tfidfMap(qTokens);
    const qNorm = Math.hypot(...Object.values(qVec)) || 1;

    const scored = corpus
      .map((doc, idx) => {
        const dVec = tfidfMap(docTokens[idx]);
        const dNorm = Math.hypot(...Object.values(dVec)) || 1;
        let dot = 0;
        const matched = [];
        Object.entries(qVec).forEach(([t, w]) => {
          if (dVec[t]) {
            dot += w * dVec[t];
            matched.push(t);
          }
        });
        const score = qTokens.length ? dot / (qNorm * dNorm) : 0;
        return { ...doc, score, matched: Array.from(new Set(matched)).slice(0, 6) };
      })
      .sort((a, b) => b.score - a.score);

    const best = scored[0];
    if (topScoreEl) topScoreEl.textContent = `top cos(θ) = ${best ? best.score.toFixed(3) : "0.000"}`;

    resultsEl.innerHTML = scored
      .map(
        (item, i) => `
        <div class="vec-row ${i === 0 && item.score > 0 ? "top" : ""}">
          <div class="vec-row-top">
            <div>
              <span class="vec-row-title">${escapeHtml(item.title)}</span>
              <span class="vec-row-cat">${escapeHtml(item.kind)}</span>
            </div>
            <span class="vec-score">${item.score.toFixed(3)}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.min(100, item.score * 165).toFixed(1)}%"></div>
          </div>
          <div class="vec-terms">
            ${
              item.matched.length
                ? `matched: ${item.matched.map((t) => escapeHtml(t)).join(" · ")}`
                : "no direct token overlap"
            }
          </div>
        </div>`
      )
      .join("");

    // Draw 2D scatter plot
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, rect.width || 420);
    const h = 270;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue("--accent").trim() || "#1d4ed8";
    const teal = styles.getPropertyValue("--teal").trim() || "#0d9488";
    const ink = styles.getPropertyValue("--ink").trim() || "#0f172a";
    const muted = styles.getPropertyValue("--muted").trim() || "#5b677a";
    const border = styles.getPropertyValue("--border").trim() || "#dfe5ee";

    ctx.clearRect(0, 0, w, h);

    // Subtle coordinate grid
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    for (let gx = 40; gx < w; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 36; gy < h; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Place query centroid weighted by cosine similarity
    let qx = 0.5;
    let qy = 0.5;
    const totalW = scored.reduce((sum, s) => sum + s.score, 0);
    if (totalW > 0) {
      qx = scored.reduce((sum, s) => sum + s.x * s.score, 0) / totalW;
      qy = scored.reduce((sum, s) => sum + s.y * s.score, 0) / totalW;
    }

    const px = (x) => 36 + x * (w - 72);
    const py = (y) => 28 + y * (h - 56);

    // Similarity rays from query vector to each doc
    scored.forEach((doc) => {
      ctx.beginPath();
      ctx.moveTo(px(qx), py(qy));
      ctx.lineTo(px(doc.x), py(doc.y));
      const alpha = Math.min(0.85, 0.08 + doc.score * 1.4);
      ctx.strokeStyle = doc.id === best.id && doc.score > 0 ? accent : teal;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1 + doc.score * 3.5;
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Draw doc nodes
    scored.forEach((doc) => {
      const cx = px(doc.x);
      const cy = py(doc.y);
      const isTop = doc.id === best.id && doc.score > 0;
      ctx.beginPath();
      ctx.arc(cx, cy, isTop ? 9 : 6, 0, Math.PI * 2);
      ctx.fillStyle = isTop ? accent : teal;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = styles.getPropertyValue("--surface").trim() || "#fff";
      ctx.stroke();

      ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.fillText(doc.title, cx, cy - 13);
      ctx.font = "500 10px 'JetBrains Mono', monospace";
      ctx.fillStyle = muted;
      ctx.fillText(doc.score.toFixed(2), cx, cy + 20);
    });

    // Draw Query marker
    ctx.beginPath();
    ctx.arc(px(qx), py(qy), 7.5, 0, Math.PI * 2);
    ctx.fillStyle = "#d97706";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = styles.getPropertyValue("--surface").trim() || "#fff";
    ctx.stroke();

    ctx.font = "700 10px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#d97706";
    ctx.textAlign = "center";
    ctx.fillText("QUERY", px(qx), py(qy) + 19);
  }

  function initVectorLab() {
    const presetsEl = $("#vec-presets");
    const input = $("#vec-query");
    if (!presetsEl || !input) return;

    presetsEl.innerHTML = VEC_PRESETS.map(
      (q, i) => `<button type="button" class="preset-chip" data-vec-preset="${i}">“${escapeHtml(q.slice(0, 34))}${q.length > 34 ? "…" : ""}”</button>`
    ).join("");

    $$("[data-vec-preset]", presetsEl).forEach((btn) => {
      btn.addEventListener("click", () => {
        input.value = VEC_PRESETS[Number(btn.dataset.vecPreset)];
        computeSimilarity();
      });
    });

    $("#vec-run-btn")?.addEventListener("click", computeSimilarity);
    input.addEventListener("input", computeSimilarity);
    window.addEventListener("resize", () => {
      if (activeLabTab === "vector") computeSimilarity();
    });
  }

  /* ---- Tab 3: Career Timeline & Skill Coverage ---- */
  const MILESTONES = [
    { year: "2019–20", kind: "Education", title: "SSC (10th) · 88%", detail: "Deulgaon Raja High School — State Board. Completed SSC with 88%." },
    { year: "2020–21", kind: "Education", title: "HSC Science · 82%", detail: "Swargiya Bhaskar Rav Shinge College — Science, State Board. Completed HSC with 82%." },
    { year: "Sep 2023", kind: "Degree", title: "B.Tech AI Begins", detail: "Started Bachelor of Technology in Artificial Intelligence at RTMNU Nagpur (graduating Mar 2027)." },
    { year: "Jun 2024", kind: "Cert", title: "SQL Certification", detail: "Earned SQL Certification from Geekstar, strengthening relational querying and reporting foundations." },
    { year: "Apr 2025", kind: "Cert", title: "Python & ML Certs", detail: "Completed Python Developer and Machine Learning Certifications via Skillected." },
    { year: "Jun 2025", kind: "Intern", title: "SkillEcted Trainee", detail: "Data Science with AI/ML Trainee Intern (Jun–Dec 2025, Hybrid · Nagpur). Earned Certificate ID: DSCPT321." },
    { year: "Feb 2026", kind: "Intern", title: "Graphura India", detail: "Data Scientist & AI Intern (Feb–Aug 2026, Remote). End-to-end ML, NLP, SQL & Power BI workflows." },
    { year: "Apr 2026", kind: "Project", title: "AI Memory Engine", detail: "Long-term memory module for LLM agents with FAISS similarity search, RAG & snapshot summarization." },
    { year: "May 2026", kind: "Cert", title: "GenAI & ChatGPT", detail: "GeeksforGeeks certification (ID: d191c09cde5f6b9764b9960f05a4e046) + Anthropic AI Fluency in Jun 2026." },
    { year: "Jun 2026", kind: "Project", title: "Loan-Doc Analyser", detail: "AI loan document analysis using LLMs, RAG, NLP PDF parsing & FAISS / ChromaDB semantic Q&A." },
  ];

  function renderTimelineAndCoverage() {
    const chartEl = $("#milestone-chart");
    const detailEl = $("#milestone-detail");
    if (chartEl && detailEl) {
      chartEl.innerHTML = MILESTONES.map(
        (m, idx) => `
        <button type="button" class="milestone-node ${idx === activeMilestoneIdx ? "active" : ""}" data-milestone="${idx}">
          <span class="m-year">${escapeHtml(m.year)}</span>
          <span class="m-kind">${escapeHtml(m.kind)}</span>
          <span class="m-title">${escapeHtml(m.title)}</span>
        </button>`
      ).join("");

      const active = MILESTONES[activeMilestoneIdx];
      detailEl.innerHTML = `<strong>${escapeHtml(active.year)} — ${escapeHtml(active.title)}:</strong> ${escapeHtml(active.detail)}`;

      $$("[data-milestone]", chartEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          activeMilestoneIdx = Number(btn.dataset.milestone);
          renderTimelineAndCoverage();
        });
      });
    }

    const covEl = $("#coverage-bars");
    if (covEl) {
      const maxCount = Math.max(...data.skillGroups.map((g) => g.items.length), 1);
      covEl.innerHTML = data.skillGroups
        .map(
          (g) => `
          <div class="cov-row">
            <div class="cov-head">
              <span class="cov-name">${escapeHtml(g.category)}</span>
              <span class="cov-count">${g.items.length} skills</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${((g.items.length / maxCount) * 100).toFixed(1)}%"></div>
            </div>
          </div>`
        )
        .join("");
    }
  }

  function switchLabTab(tabName) {
    activeLabTab = tabName;
    $$("[data-lab-tab]").forEach((btn) => {
      const on = btn.dataset.labTab === tabName;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", String(on));
    });
    $("#lab-sql").hidden = tabName !== "sql";
    $("#lab-vector").hidden = tabName !== "vector";
    $("#lab-timeline").hidden = tabName !== "timeline";

    if (tabName === "vector") requestAnimationFrame(computeSimilarity);
    if (tabName === "timeline") renderTimelineAndCoverage();
  }

  function initDataLab() {
    $$("[data-lab-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchLabTab(btn.dataset.labTab));
    });
    initSqlConsole();
    initVectorLab();
    renderTimelineAndCoverage();
  }

  /* ---------------- Projects ---------------- */
  function renderProjectFilters() {
    const container = $("#project-filters");
    if (!container) return;
    const allCats = new Set(["All"]);
    data.projects.forEach((p) => p.categories.forEach((c) => allCats.add(c)));

    container.innerHTML = Array.from(allCats)
      .map(
        (cat) => `
        <button
          type="button"
          role="tab"
          aria-selected="${cat === activeProjectFilter}"
          class="filter-chip ${cat === activeProjectFilter ? "active" : ""}"
          data-filter="${escapeHtml(cat)}"
        >${escapeHtml(cat)}</button>`
      )
      .join("");

    $$(".filter-chip", container).forEach((btn) => {
      btn.addEventListener("click", () => {
        activeProjectFilter = btn.dataset.filter;
        renderProjectFilters();
        renderProjects();
      });
    });
  }

  function renderProjects() {
    const grid = $("#projects-grid");
    if (!grid) return;

    const list =
      activeProjectFilter === "All"
        ? data.projects
        : data.projects.filter((p) => p.categories.includes(activeProjectFilter));

    grid.innerHTML = list
      .map(
        (p) => `
        <article class="project-card" id="card-${escapeHtml(p.id)}" data-id="${escapeHtml(p.id)}">
          <div class="project-card-top">
            <span class="project-index font-mono">PROJECT ${escapeHtml(p.index)}</span>
            <span class="project-period font-mono">${escapeHtml(p.period)}</span>
          </div>

          <h3 class="project-title">${escapeHtml(p.title)}</h3>
          <p class="project-subtitle">${escapeHtml(p.subtitle)}</p>
          <p class="project-summary">${escapeHtml(p.summary)}</p>

          <div class="mini-pipeline" aria-label="Architecture pipeline">
            ${p.pipeline
              .map(
                (st) => `
                <div class="mini-step">
                  <span class="mini-step-num">${escapeHtml(st.step)}</span>
                  <span class="mini-step-name">${escapeHtml(st.name)}</span>
                  <span class="mini-step-detail">${escapeHtml(st.detail)}</span>
                </div>`
              )
              .join("")}
          </div>

          <div class="tag-row">
            ${p.stack.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
          </div>

          <div class="project-actions">
            <button type="button" class="btn btn-sm btn-primary" data-open-drawer="${escapeHtml(p.id)}">
              View Case Study →
            </button>
            <button type="button" class="btn btn-sm btn-outline" data-inspect-pipeline="${escapeHtml(p.id)}">
              Step Through Pipeline
            </button>
            ${
              p.repoLabel
                ? `<a href="${p.repoUrl ? escapeHtml(p.repoUrl) : "#"}" class="btn btn-sm btn-ghost" data-repo-link="${escapeHtml(p.id)}">${escapeHtml(p.repoLabel)} ↗</a>`
                : ""
            }
          </div>
        </article>`
      )
      .join("");

    $$("[data-open-drawer]", grid).forEach((btn) => {
      btn.addEventListener("click", () => openProjectDrawer(btn.dataset.openDrawer));
    });

    $$("[data-inspect-pipeline]", grid).forEach((btn) => {
      btn.addEventListener("click", () => {
        activeExplorerProjectId = btn.dataset.inspectPipeline;
        activeExplorerStage = 0;
        renderExplorer();
        $("#architecture-explorer")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    $$("[data-repo-link]", grid).forEach((el) => {
      const proj = data.projects.find((p) => p.id === el.dataset.repoLink);
      wireExternalLink(el, proj?.repoUrl, `${proj?.title || "Project"} GitHub`);
    });

    applySkillHighlights();
  }

  /* ---------------- RAG Pipeline Explorer + Auto-Step ---------------- */
  function renderExplorer() {
    const proj = data.projects.find((p) => p.id === activeExplorerProjectId) || data.projects[0];
    if (!proj || !proj.demo) return;

    const switchEl = $("#explorer-switch");
    if (switchEl) {
      switchEl.innerHTML = data.projects
        .map(
          (p) => `
          <button
            type="button"
            role="tab"
            aria-selected="${p.id === proj.id}"
            class="switch-btn ${p.id === proj.id ? "active" : ""}"
            data-explorer-proj="${escapeHtml(p.id)}"
          >${escapeHtml(p.title)}</button>`
        )
        .join("");

      $$("[data-explorer-proj]", switchEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          stopAutoplay();
          activeExplorerProjectId = btn.dataset.explorerProj;
          activeExplorerStage = 0;
          renderExplorer();
        });
      });
    }

    const queryEl = $("#explorer-query-text");
    if (queryEl) queryEl.textContent = `“${proj.demo.sampleQuery}”`;

    const stages = proj.demo.stages;
    const progressEl = $("#explorer-progress-bar");
    if (progressEl) {
      progressEl.style.width = `${((activeExplorerStage + 1) / stages.length) * 100}%`;
    }

    const stagesEl = $("#explorer-stages");
    if (stagesEl) {
      stagesEl.innerHTML = stages
        .map(
          (st, idx) => `
          <button
            type="button"
            role="tab"
            aria-selected="${idx === activeExplorerStage}"
            class="stage-btn ${idx === activeExplorerStage ? "active" : ""}"
            data-stage-idx="${idx}"
          >
            <span class="stage-btn-num">STAGE 0${idx + 1}</span>
            <span class="stage-btn-title">${escapeHtml(st.title)}</span>
          </button>`
        )
        .join("");

      $$("[data-stage-idx]", stagesEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          stopAutoplay();
          activeExplorerStage = Number(btn.dataset.stageIdx);
          renderExplorer();
        });
      });
    }

    const current = stages[activeExplorerStage] || stages[0];
    const detailEl = $("#explorer-detail");
    if (detailEl && current) {
      detailEl.innerHTML = `
        <div class="detail-head">
          <h4>0${activeExplorerStage + 1}. ${escapeHtml(current.title)}</h4>
          <span class="detail-tag">${escapeHtml(current.tag)}</span>
        </div>
        <p class="detail-desc">${escapeHtml(current.description)}</p>
        <div class="detail-output">↳ ${escapeHtml(current.output)}</div>
      `;
    }

    const prevBtn = $("#explorer-prev");
    const nextBtn = $("#explorer-next");
    if (prevBtn) prevBtn.disabled = activeExplorerStage <= 0;
    if (nextBtn) nextBtn.disabled = activeExplorerStage >= stages.length - 1;
  }

  function stopAutoplay() {
    if (explorerTimer) {
      clearInterval(explorerTimer);
      explorerTimer = null;
    }
    const btn = $("#explorer-autoplay");
    if (btn) btn.textContent = "▶ Auto-Step";
  }

  function initExplorerNav() {
    $("#explorer-prev")?.addEventListener("click", () => {
      stopAutoplay();
      if (activeExplorerStage > 0) {
        activeExplorerStage -= 1;
        renderExplorer();
      }
    });
    $("#explorer-next")?.addEventListener("click", () => {
      stopAutoplay();
      const proj = data.projects.find((p) => p.id === activeExplorerProjectId) || data.projects[0];
      if (proj && activeExplorerStage < proj.demo.stages.length - 1) {
        activeExplorerStage += 1;
        renderExplorer();
      }
    });
    $("#explorer-autoplay")?.addEventListener("click", () => {
      if (explorerTimer) {
        stopAutoplay();
        return;
      }
      const btn = $("#explorer-autoplay");
      if (btn) btn.textContent = "❚❚ Pause";
      explorerTimer = setInterval(() => {
        const proj = data.projects.find((p) => p.id === activeExplorerProjectId) || data.projects[0];
        activeExplorerStage = (activeExplorerStage + 1) % proj.demo.stages.length;
        renderExplorer();
      }, 2200);
    });
  }

  /* ---------------- Project Detail Drawer ---------------- */
  function openProjectDrawer(projectId) {
    const proj = data.projects.find((p) => p.id === projectId);
    const backdrop = $("#drawer-backdrop");
    const body = $("#drawer-body");
    const eyebrow = $("#drawer-eyebrow");
    if (!proj || !backdrop || !body) return;

    lastFocusedEl = document.activeElement;
    eyebrow.textContent = `PROJECT ${proj.index} · ${proj.period}`;

    body.innerHTML = `
      <div>
        <h3 class="drawer-title" id="drawer-title">${escapeHtml(proj.title)}</h3>
        <p class="drawer-subtitle">${escapeHtml(proj.subtitle)}</p>
      </div>

      <div class="drawer-block">
        <div class="drawer-section-label">Problem</div>
        <p>${escapeHtml(proj.problem)}</p>
      </div>

      <div class="drawer-block">
        <div class="drawer-section-label">System Approach</div>
        <p>${escapeHtml(proj.approach)}</p>
      </div>

      <div class="drawer-block">
        <div class="drawer-section-label">Pipeline Architecture</div>
        <div class="drawer-pipeline">
          ${proj.pipeline
            .map(
              (st) => `
              <div class="drawer-pipe-step">
                <span class="mini-step-num">${escapeHtml(st.step)}</span>
                <span class="mini-step-name">${escapeHtml(st.name)}</span>
                <span class="mini-step-detail">${escapeHtml(st.detail)}</span>
              </div>`
            )
            .join("")}
        </div>
      </div>

      <div class="drawer-block">
        <div class="drawer-section-label">Key Contributions</div>
        <ul class="drawer-bullets">
          ${proj.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
        </ul>
      </div>

      <div class="drawer-block">
        <div class="drawer-section-label">Technologies</div>
        <div class="tag-row" style="margin-bottom:0">
          ${proj.stack.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
        </div>
      </div>

      ${
        proj.repoLabel
          ? `<div><a href="${proj.repoUrl ? escapeHtml(proj.repoUrl) : "#"}" class="btn btn-primary btn-sm" id="drawer-repo-btn">Open on ${escapeHtml(proj.repoLabel)} ↗</a></div>`
          : ""
      }
    `;

    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    wireExternalLink($("#drawer-repo-btn"), proj.repoUrl, `${proj.title} GitHub`);
    $("#drawer-close")?.focus();
  }

  function closeProjectDrawer() {
    const backdrop = $("#drawer-backdrop");
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function initDrawer() {
    $("#drawer-close")?.addEventListener("click", closeProjectDrawer);
    $("#drawer-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "drawer-backdrop") closeProjectDrawer();
    });
  }

  /* ---------------- Experience ---------------- */
  function renderExperience() {
    const timeline = $("#experience-timeline");
    if (!timeline) return;

    timeline.innerHTML = data.experience
      .map(
        (exp) => `
        <article class="exp-card reveal" id="card-${escapeHtml(exp.id)}" data-id="${escapeHtml(exp.id)}">
          <div class="exp-meta">
            <span class="exp-period">${escapeHtml(exp.period)}</span>
            <span class="exp-company">${escapeHtml(exp.company)}</span>
            <span class="exp-location">${escapeHtml(exp.location)}</span>
            ${
              exp.credentialId
                ? `<button type="button" class="exp-cred" data-copy-cred="${escapeHtml(exp.credentialId)}" title="Copy internship certificate ID">ID: ${escapeHtml(exp.credentialId)} ⧉</button>`
                : ""
            }
          </div>

          <div>
            <h3 class="exp-role">
              ${escapeHtml(exp.role)}
              <span class="exp-type">${escapeHtml(exp.type)}</span>
            </h3>
            <p class="exp-summary">${escapeHtml(exp.summary)}</p>
            <ul class="exp-bullets">
              ${exp.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
            </ul>
            <div class="tag-row" style="margin-bottom:0">
              ${exp.skills.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("")}
            </div>
          </div>
        </article>`
      )
      .join("");

    $$("[data-copy-cred]", timeline).forEach((btn) => {
      btn.addEventListener("click", () =>
        copyText(btn.dataset.copyCred, `Certificate ID copied: ${btn.dataset.copyCred}`)
      );
    });
  }

  /* ---------------- Skills & Cross-Referencing ---------------- */
  function getEntityLabel(id) {
    const proj = data.projects.find((p) => p.id === id);
    if (proj) return `Project: ${proj.title}`;
    const exp = data.experience.find((e) => e.id === id);
    if (exp) return `Role: ${exp.company}`;
    return id;
  }

  function applySkillHighlights() {
    $$(".project-card, .exp-card").forEach((card) => card.classList.remove("highlighted"));
    if (!activeSkill) return;
    (data.skillLinks[activeSkill] || []).forEach((id) => {
      $(`#card-${id}`)?.classList.add("highlighted");
    });
  }

  function renderSkillInspector() {
    const inspector = $("#skill-inspector");
    if (!inspector) return;

    if (!activeSkill) {
      inspector.hidden = true;
      return;
    }

    const targets = data.skillLinks[activeSkill] || [];
    inspector.hidden = false;
    inspector.innerHTML = `
      <div>Applied <strong>${escapeHtml(activeSkill)}</strong> in:</div>
      <div class="inspector-links">
        ${targets
          .map((id) => `<a href="#card-${escapeHtml(id)}" class="inspector-pill">${escapeHtml(getEntityLabel(id))}</a>`)
          .join("")}
        <button type="button" class="btn btn-sm btn-ghost" id="clear-skill">Clear ×</button>
      </div>
    `;

    $("#clear-skill")?.addEventListener("click", () => {
      activeSkill = null;
      renderSkills();
      renderSkillInspector();
      applySkillHighlights();
    });

    $$(".inspector-pill", inspector).forEach((link) => {
      link.addEventListener("click", (e) => {
        const target = $(link.getAttribute("href"));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
  }

  function renderSkills() {
    const grid = $("#skills-grid");
    if (!grid) return;

    grid.innerHTML = data.skillGroups
      .map(
        (group) => `
        <article class="skill-card reveal">
          <h3 class="skill-card-title">${escapeHtml(group.category)}</h3>
          <p class="skill-card-desc">${escapeHtml(group.description)}</p>
          <div class="skill-pills">
            ${group.items
              .map((item) =>
                data.skillLinks[item]
                  ? `<button type="button" class="skill-pill ${activeSkill === item ? "active" : ""}" data-skill="${escapeHtml(item)}" title="Show where ${escapeHtml(item)} is used">${escapeHtml(item)}</button>`
                  : `<span class="skill-pill">${escapeHtml(item)}</span>`
              )
              .join("")}
          </div>
        </article>`
      )
      .join("");

    $$("button.skill-pill", grid).forEach((btn) => {
      btn.addEventListener("click", () => {
        const skill = btn.dataset.skill;
        activeSkill = activeSkill === skill ? null : skill;
        renderSkills();
        renderSkillInspector();
        applySkillHighlights();
      });
    });
  }

  /* ---------------- Credentials ---------------- */
  function renderCredentials() {
    const eduList = $("#education-list");
    if (eduList) {
      eduList.innerHTML = data.education
        .map(
          (edu) => `
          <article class="edu-card ${edu.primary ? "primary" : ""}">
            <div class="edu-top">
              <h4 class="edu-degree">${escapeHtml(edu.degree)}</h4>
              <span class="edu-period">${escapeHtml(edu.period)}</span>
            </div>
            <p class="edu-school">${escapeHtml(edu.institution)} · ${escapeHtml(edu.location)}</p>
            ${edu.score ? `<span class="edu-score">Percentage: ${escapeHtml(edu.score)}</span>` : ""}
            ${
              edu.coursework
                ? `<div class="edu-courses">${edu.coursework.map((c) => `<span class="tag">${escapeHtml(c)}</span>`).join("")}</div>`
                : ""
            }
          </article>`
        )
        .join("");
    }

    const certList = $("#certifications-list");
    if (certList) {
      certList.innerHTML = data.certifications
        .map(
          (cert) => `
          <article class="cert-card">
            <div class="cert-top">
              <h4 class="cert-title">${escapeHtml(cert.title)}</h4>
              <span class="cert-date">${escapeHtml(cert.date)}</span>
            </div>
            <p class="cert-issuer">${escapeHtml(cert.issuer)}</p>
            ${
              cert.credentialId
                ? `<button type="button" class="cert-id-btn" data-copy-id="${escapeHtml(cert.credentialId)}" title="Click to copy credential ID">ID: ${escapeHtml(cert.credentialId)} ⧉</button>`
                : ""
            }
          </article>`
        )
        .join("");

      $$("[data-copy-id]", certList).forEach((btn) => {
        btn.addEventListener("click", () =>
          copyText(btn.dataset.copyId, "Credential ID copied to clipboard")
        );
      });
    }
  }

  /* ---------------- Command Palette (Ctrl+K) ---------------- */
  function getCommandItems() {
    return [
      { label: "Download Resume (Vivek_Khedekar_Resume.pdf)", tag: "PDF", run: triggerResumeDownload },
      { label: "Open Printable CV Preview", tag: "PAGE", run: () => window.open("resume.html", "_blank", "noopener") },
      { label: "Switch Bright / Dark Theme", tag: "THEME", run: toggleTheme },
      { label: "Open SQL Portfolio Console", tag: "DATA LAB", run: () => { switchLabTab("sql"); $("#datalab").scrollIntoView({ behavior: "smooth" }); } },
      { label: "Open Live Vector Similarity Lab", tag: "DATA LAB", run: () => { switchLabTab("vector"); $("#datalab").scrollIntoView({ behavior: "smooth" }); } },
      { label: "Open Career Timeline & Coverage", tag: "DATA LAB", run: () => { switchLabTab("timeline"); $("#datalab").scrollIntoView({ behavior: "smooth" }); } },
      { label: "View Case Study: Loan-Doc Analyser", tag: "PROJECT", run: () => openProjectDrawer("loan-doc-analyser") },
      { label: "View Case Study: AI Memory Engine", tag: "PROJECT", run: () => openProjectDrawer("ai-memory-engine") },
      { label: "Jump to Experience", tag: "SECTION", run: () => $("#experience").scrollIntoView({ behavior: "smooth" }) },
      { label: "Jump to Technical Skills", tag: "SECTION", run: () => $("#skills").scrollIntoView({ behavior: "smooth" }) },
      { label: "Jump to Education & Certifications", tag: "SECTION", run: () => $("#credentials").scrollIntoView({ behavior: "smooth" }) },
      { label: "Copy Email (vivekkhedekar007@gmail.com)", tag: "COPY", run: () => copyText(data.profile.email, `Email copied: ${data.profile.email}`) },
      { label: "Copy Phone (9607773097)", tag: "COPY", run: () => copyText(data.profile.phone, `Phone copied: ${data.profile.phone}`) },
    ];
  }

  function renderCmdList() {
    const input = $("#cmd-input");
    const listEl = $("#cmd-list");
    if (!input || !listEl) return;

    const q = input.value.trim().toLowerCase();
    const filtered = getCommandItems().filter(
      (item) => !q || item.label.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q)
    );

    if (cmdSelectedIdx >= filtered.length) cmdSelectedIdx = 0;

    listEl.innerHTML = filtered.length
      ? filtered
          .map(
            (item, idx) => `
            <button type="button" class="cmd-item ${idx === cmdSelectedIdx ? "selected" : ""}" data-cmd-idx="${idx}">
              <span>${escapeHtml(item.label)}</span>
              <span class="cmd-item-tag">${escapeHtml(item.tag)}</span>
            </button>`
          )
          .join("")
      : `<div class="sql-empty font-mono" style="margin:6px;">No matching actions.</div>`;

    $$("[data-cmd-idx]", listEl).forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = filtered[Number(btn.dataset.cmdIdx)];
        closeCmd();
        chosen?.run();
      });
    });

    listEl._filtered = filtered;
  }

  function openCmd() {
    const backdrop = $("#cmd-backdrop");
    const input = $("#cmd-input");
    if (!backdrop || !input) return;
    backdrop.hidden = false;
    input.value = "";
    cmdSelectedIdx = 0;
    renderCmdList();
    input.focus();
  }

  function closeCmd() {
    const backdrop = $("#cmd-backdrop");
    if (backdrop) backdrop.hidden = true;
  }

  function initCommandPalette() {
    $("#cmd-open")?.addEventListener("click", openCmd);
    $("#cmd-close")?.addEventListener("click", closeCmd);
    $("#cmd-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "cmd-backdrop") closeCmd();
    });
    $("#cmd-input")?.addEventListener("input", () => {
      cmdSelectedIdx = 0;
      renderCmdList();
    });
    $("#cmd-input")?.addEventListener("keydown", (e) => {
      const list = $("#cmd-list")?._filtered || [];
      if (e.key === "ArrowDown") {
        e.preventDefault();
        cmdSelectedIdx = (cmdSelectedIdx + 1) % Math.max(1, list.length);
        renderCmdList();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        cmdSelectedIdx = (cmdSelectedIdx - 1 + Math.max(1, list.length)) % Math.max(1, list.length);
        renderCmdList();
      } else if (e.key === "Enter" && list[cmdSelectedIdx]) {
        e.preventDefault();
        const chosen = list[cmdSelectedIdx];
        closeCmd();
        chosen.run();
      }
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const backdrop = $("#cmd-backdrop");
        if (backdrop && backdrop.hidden) openCmd();
        else closeCmd();
      } else if (e.key === "Escape") {
        closeCmd();
        closeProjectDrawer();
      }
    });
  }

  /* ---------------- Contact ---------------- */
  function initContact() {
    $("#contact-email-card")?.addEventListener("click", () => {
      copyText(data.profile.email, `Email copied: ${data.profile.email}`);
    });
    $("#contact-phone-card")?.addEventListener("click", () => {
      copyText(data.profile.phone, `Phone copied: ${data.profile.phone}`);
    });

    const form = $("#contact-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = $("#sender-name").value.trim();
        const subject = $("#sender-subject").value.trim();
        const message = $("#sender-message").value.trim();
        if (!name || !subject || !message) {
          showToast("Please fill out your name, subject, and message.");
          return;
        }
        const body = `${message}\n\n— ${name}`;
        window.location.href = `mailto:${encodeURIComponent(data.profile.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        showToast("Opening your email client...");
      });
    }

    const yearEl = $("#footer-year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------------- Navigation & Reveals ---------------- */
  function initNavigation() {
    const header = $("#site-header");
    const onScroll = () => header?.classList.toggle("scrolled", window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const menuBtn = $("#mobile-menu-toggle");
    const mobileNav = $("#mobile-nav");
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener("click", () => {
        const isOpen = !mobileNav.hidden;
        mobileNav.hidden = isOpen;
        menuBtn.setAttribute("aria-expanded", String(!isOpen));
      });
      $$("a", mobileNav).forEach((link) => {
        link.addEventListener("click", () => {
          mobileNav.hidden = true;
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    const navLinks = $$(".site-nav a[data-nav]");
    const sections = navLinks.map((a) => $(`#${a.dataset.nav}`)).filter(Boolean);
    if ("IntersectionObserver" in window && sections.length) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              navLinks.forEach((a) => a.classList.toggle("active", a.dataset.nav === entry.target.id));
            }
          });
        },
        { rootMargin: "-30% 0px -60% 0px" }
      );
      sections.forEach((sec) => spy.observe(sec));
    }
  }

  function initReveals() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ---------------- Hero Vector Constellation Canvas ---------------- */
  function initVectorCanvas() {
    const canvas = $("#vector-canvas");
    if (!canvas) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let nodes = [];
    let rafId = null;
    const pointer = { x: -9999, y: -9999 };

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(44, Math.max(20, Math.floor((width * height) / 24000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.8 + 1.2,
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const styles = getComputedStyle(document.documentElement);
      const nodeColor = styles.getPropertyValue("--node-color").trim() || "rgba(29,78,216,0.34)";
      const edgeColor = styles.getPropertyValue("--edge-color").trim() || "rgba(29,78,216,0.09)";

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dist = Math.hypot(n.x - m.x, n.y - m.y);
          if (dist < 140) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = edgeColor;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        const pd = Math.hypot(n.x - pointer.x, n.y - pointer.y);
        if (pd < 145) {
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = nodeColor;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = nodeColor;
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    }

    canvas.parentElement.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    });
    canvas.parentElement.addEventListener("mouseleave", () => {
      pointer.x = -9999;
      pointer.y = -9999;
    });

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 160);
    });

    resize();
    draw();
  }

  /* ---------------- Boot ---------------- */
  initThemeAndProgress();
  renderHero();
  initClock();
  initDataLab();
  renderProjectFilters();
  renderProjects();
  renderExplorer();
  initExplorerNav();
  initDrawer();
  renderExperience();
  renderSkills();
  renderCredentials();
  initCommandPalette();
  initContact();
  initNavigation();
  initReveals();
  initVectorCanvas();
})();
