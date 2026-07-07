import React from "react";

const css = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,400&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --green: #00ff80;
  --green-dim: rgba(0,255,128,0.12);
  --green-line: rgba(0,255,128,0.22);
  --green-strong: rgba(0,255,128,0.38);
  --red-dim: rgba(255,70,70,0.08);
  --red-line: rgba(255,70,70,0.18);
  --text: rgba(210,232,255,0.88);
  --text-dim: rgba(170,210,255,0.58);
  --white: #fff;
  --card-bg: rgba(255,255,255,0.035);
  --card-border: rgba(0,255,128,0.14);
  --t: 0.28s cubic-bezier(.4,0,.2,1);
}

html { scroll-behavior: smooth; }

body{
  background: linear-gradient(90deg, #0b1d3a 0%, #0555b5 100%);
  color:#f0f6ff;
  overflow-x:hidden;
  line-height:1.6;
}

/* GRID BG */
body::before{
  content:'';position:fixed;inset:0;pointer-events:none;z-index:0;
  background-image:
    linear-gradient(rgba(0,255,128,0.04) 1px,transparent 1px),
    linear-gradient(90deg,rgba(0,255,128,0.04) 1px,transparent 1px);
  background-size:48px 48px;
}

/* GRADIENT BG LAYER */
body::after{
  content:'';
  position:fixed;
  inset:0;
  pointer-events:none;
  z-index:0;
  background:
    radial-gradient(ellipse 80% 60% at 10% 0%,rgba(0,100,255,0.15) 0%,transparent 60%),
    radial-gradient(ellipse 60% 50% at 90% 100%,rgba(0,200,255,0.10) 0%,transparent 60%);
}


.page { position:relative; z-index:1; }

/* ─── LAYOUT ─── */
.sec { padding: 96px 32px 0; }
.sec-sm { padding: 64px 32px 0; }
.wrap { max-width: 1200px; margin: auto; }

/* ─── DIVIDER ─── */
.div {
  height:1px; margin:80px 32px 0;
  background:linear-gradient(90deg,transparent,var(--green-line) 30%,var(--green-line) 70%,transparent);
}

/* ─── TYPOGRAPHY ─── */
.eyebrow {
  display:inline-flex; align-items:center; gap:8px;
  font-size:11px; font-weight:700; letter-spacing:.14em; text-transform:uppercase;
  color:var(--green); margin-bottom:14px;
}
.eyebrow::before { content:''; width:28px; height:1.5px; background:var(--green); }

.d1 {
  font-size:clamp(44px,5.5vw,72px);
  font-weight:800; color:#fff;
  line-height:1.05; letter-spacing:-.03em;
  margin-bottom:22px;
}
.d1 em,.h2 em { color:var(--green); font-style:normal; }

.h2 {
  font-size:clamp(30px,3.8vw,48px);
  font-weight:700; color:#fff;
  line-height:1.12; letter-spacing:-.025em;
  margin-bottom:16px;
}

.h3 {
  font-size:20px; font-weight:700; color:#fff;
  line-height:1.3; margin-bottom:8px;
}

.lead { font-size:18px; color:var(--text); line-height:1.8; max-width:640px; }
.body { font-size:15px; color:var(--text-dim); line-height:1.8; }
.caption { font-size:13px; color:var(--text-dim); line-height:1.7; }

/* ─── BADGE / PILL ─── */
.badge {
  display:inline-flex; align-items:center; gap:8px;
  background:var(--green-dim); border:1px solid var(--green-line);
  border-radius:100px; padding:6px 18px; margin-bottom:28px;
  font-size:11.5px; font-weight:600; color:var(--green);
  letter-spacing:.08em; text-transform:uppercase;
}
.badge-dot {
  width:7px; height:7px; border-radius:50%;
  background:var(--green);
  animation: blink 2s ease-in-out infinite;
}
@keyframes blink { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(.7)} }

.tag {
  display:inline-block; padding:5px 14px;
  background:var(--green-dim); border:1px solid var(--green-line);
  border-radius:100px; font-size:11px; font-weight:600;
  color:var(--green); letter-spacing:.06em;
}
.tag-neutral {
  background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.09);
  color:var(--text-dim);
}

/* ─── TWO-COL ─── */
.two-col { display:grid; grid-template-columns:1fr 1fr; gap:72px; align-items:center; }
.two-col-rev { display:grid; grid-template-columns:1fr 1fr; gap:72px; align-items:center; }
@media(max-width:900px){
  .two-col,.two-col-rev { grid-template-columns:1fr; gap:44px; }
  .two-col-rev .img-block { order:-1; }
}

/* ─── IMAGE BLOCK ─── */
.img-block {
  position:relative; border-radius:24px; overflow:hidden;
  border:1px solid var(--green-line);
  background:rgba(255,255,255,0.03);
  min-height:340px;
  display:flex; align-items:center; justify-content:center;
}
.img-block img { width:100%; max-width:460px; border-radius:16px; display:block; }
.img-block-glow {
  position:absolute; inset:0; pointer-events:none;
  background:radial-gradient(ellipse at 50% 100%,rgba(0,255,128,0.07),transparent 55%);
}
/* Placeholder when no image */
.img-placeholder {
  width:100%; min-height:340px;
  display:flex; flex-direction:column;
  align-items:center; justify-content:center; gap:16px;
  padding:48px 32px; text-align:center;
}
.img-placeholder svg { color:var(--green); opacity:.5; width:48px; height:48px; }
.img-placeholder span { font-size:12px; color:var(--text-dim); letter-spacing:.06em; text-transform:uppercase; }

/* ─── CARD ─── */
.card {
  background:var(--card-bg); border:1px solid var(--card-border);
  border-radius:20px; padding:28px 26px;
  display:flex; flex-direction:column; gap:14px;
  position:relative; overflow:hidden;
  transition:transform var(--t), border-color var(--t);
}
.card::after {
  content:''; position:absolute; inset:0; opacity:0;
  background:radial-gradient(ellipse at 50% 0%,rgba(0,255,128,0.06),transparent 55%);
  transition:opacity var(--t);
}
.card:hover { transform:translateY(-5px); border-color:var(--green-strong); }
.card:hover::after { opacity:1; }

.card-icon {
  width:48px; height:48px; border-radius:14px;
  background:var(--green-dim); border:1px solid var(--green-line);
  display:flex; align-items:center; justify-content:center;
  color:var(--green); flex-shrink:0;
}

/* ─── GRID LAYOUTS ─── */
.grid-3 { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; }
.grid-2 { display:grid; grid-template-columns:repeat(2,1fr); gap:20px; }
.grid-4 { display:grid; grid-template-columns:repeat(4,1fr); gap:20px; }
@media(max-width:1024px){ .grid-3 { grid-template-columns:repeat(2,1fr); } }
@media(max-width:700px){ .grid-3,.grid-2,.grid-4 { grid-template-columns:1fr; } }
@media(max-width:900px){ .grid-4 { grid-template-columns:repeat(2,1fr); } }

/* ─── CHECK LIST ─── */
.check-list { list-style:none; display:flex; flex-direction:column; gap:11px; margin-top:20px; }
.check-list li { display:flex; align-items:flex-start; gap:12px; font-size:14.5px; color:var(--text); line-height:1.55; }
.check-list li svg { flex-shrink:0; margin-top:2px; color:var(--green); }

/* ─── STAT ROW ─── */
.stat-row {
  display:grid; grid-template-columns:repeat(4,1fr);
  gap:2px; margin-top:64px;
  background:var(--green-line); border-radius:18px;
  overflow:hidden; border:1px solid var(--green-line);
}
@media(max-width:700px){ .stat-row { grid-template-columns:repeat(2,1fr); } }
.stat-cell { background:#091529; padding:30px 20px; text-align:center; }
.stat-num { font-size:34px; font-weight:800; color:#fff; }
.stat-sub { font-size:12px; color:var(--text-dim); margin-top:5px; }

/* ─── COMPARE GRID ─── */
.compare-pair { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:28px; }
@media(max-width:600px){ .compare-pair { grid-template-columns:1fr; } }
.cmp-box { border-radius:16px; padding:22px 24px; }
.cmp-bad { background:var(--red-dim); border:1px solid var(--red-line); }
.cmp-good { background:var(--green-dim); border:1px solid var(--green-line); }
.cmp-head { font-size:12px; font-weight:700; letter-spacing:.1em; text-transform:uppercase; margin-bottom:14px; }
.cmp-bad .cmp-head { color:#ff6060; }
.cmp-good .cmp-head { color:var(--green); }
.cmp-list { list-style:none; display:flex; flex-direction:column; gap:10px; }
.cmp-list li { display:flex; gap:10px; font-size:13.5px; color:var(--text); align-items:flex-start; line-height:1.5; }

/* ─── ACCENT BLOCK ─── */
.accent-block {
  border-radius:24px; padding:48px 44px;
  background:rgba(0,255,128,0.04); border:1px solid var(--green-line);
  position:relative; overflow:hidden;
}
.accent-block::before {
  content:''; position:absolute; top:0; left:0; right:0; height:1px;
  background:linear-gradient(90deg,transparent,var(--green),transparent);
  opacity:.5;
}

/* ─── DIFF ROW ─── */
.diff-row { display:flex; align-items:center; gap:16px; padding:18px 0; border-bottom:1px solid rgba(255,255,255,0.06); }
.diff-row:last-child { border-bottom:none; }
.diff-label { width:160px; font-size:13px; color:var(--text-dim); flex-shrink:0; }
.diff-other { flex:1; font-size:14px; color:#ff7070; }
.diff-byposs { flex:1; font-size:14px; color:var(--green); font-weight:500; }

/* ─── CTA ─── */
.cta-wrap { padding:100px 32px 80px; text-align:center; }
.cta-inner {
  max-width:740px; margin:auto;
  background:rgba(255,255,255,0.03); border:1px solid var(--green-line);
  border-radius:28px; padding:64px 52px;
  position:relative; overflow:hidden;
}
.cta-inner::before {
  content:''; position:absolute; bottom:0; left:50%; transform:translateX(-50%);
  width:50%; height:1px; background:var(--green); opacity:.45;
}
.cta-inner::after {
  content:''; position:absolute;
  top:-80px; left:50%; transform:translateX(-50%);
  width:400px; height:200px;
  background:radial-gradient(ellipse,rgba(0,255,128,0.08),transparent 60%);
  pointer-events:none;
}
.tag-row { display:flex; flex-wrap:wrap; gap:9px; justify-content:center; margin-top:28px; }

/* ─── FEATURE HIGHLIGHT ─── */
.feat-row { display:flex; align-items:flex-start; gap:18px; padding:20px 0; border-bottom:1px solid rgba(255,255,255,0.05); }
.feat-row:first-child { padding-top:0; }
.feat-row:last-child { border-bottom:none; }
.feat-row-icon {
  width:40px; height:40px; border-radius:11px; flex-shrink:0;
  background:var(--green-dim); border:1px solid var(--green-line);
  display:flex; align-items:center; justify-content:center;
  color:var(--green);
}
.feat-row-title { font-size:15px; font-weight:600; color:#fff; margin-bottom:4px; }
.feat-row-desc { font-size:13.5px; color:var(--text-dim); line-height:1.65; }

/* ─── SEO STRIP ─── */
.seo-strip { display:flex; flex-wrap:wrap; gap:9px; margin-top:20px; }
`;

/* ── ICONS ── */
const Ico = ({ d, s = 20 }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" style={{ width: s, height: s }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const P = {
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18M6 6l12 12",
  target: ["M12 2a10 10 0 100 20A10 10 0 0012 2z","M12 8a4 4 0 100 8 4 4 0 000-8z","M12 12h.01"],
  zap: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  funnel: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z",
  bar: ["M18 20V10","M12 20V4","M6 20v-6"],
  activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  call: ["M22 16.92v3a2 2 0 01-2.18 2 19.86 19.86 0 01-8.63-3.07A19.5 19.5 0 013.1 13.93 19.86 19.86 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.12.9.33 1.78.63 2.61a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.47-1.23a2 2 0 012.11-.45c.83.3 1.71.51 2.61.63A2 2 0 0122 16.92z"],
  kanban: ["M5 3h4v18H5z","M10 3h4v11h-4z","M15 3h4v14h-4z"],
  bell: ["M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9","M13.73 21a2 2 0 01-3.46 0"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2","M23 21v-2a4 4 0 00-3-3.87","M9 7a4 4 0 100 8 4 4 0 000-8z","M16 3.13a4 4 0 010 7.75"],
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  cloud: ["M18 10a4 4 0 00-7.75-1.36A5 5 0 005 18h13a4 4 0 000-8z"],
  mobile: ["M17 2H7a2 2 0 00-2 2v16a2 2 0 002 2h10a2 2 0 002-2V4a2 2 0 00-2-2z","M12 18h.01"],
  cpu: ["M9 2H7a2 2 0 00-2 2v2M9 22H7a2 2 0 01-2-2v-2M15 2h2a2 2 0 012 2v2M15 22h2a2 2 0 002-2v-2M2 9v2M2 13v2M22 9v2M22 13v2","M7 7h10v10H7z"],
  upload: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4","M17 8l-5-5-5 5","M12 3v12"],
  trending: ["M23 6l-9.5 9.5-5-5L1 18","M17 6h6v6"],
  img: ["M21 15l-5-5L5 21","M3 3h18v18H3z","M8.5 8.5a1 1 0 100 2 1 1 0 000-2z"],
};

const Ck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" style={{ width:14,height:14,color:"var(--green)",flexShrink:0 }}>
    <path d="M20 6L9 17l-5-5" />
  </svg>
);
const Xk = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" style={{ width:14,height:14,color:"#ff6060",flexShrink:0 }}>
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

/* Image block helper */
const Img = ({ src, alt, h = 360 }) => (
  <div className="img-block" style={{ minHeight: h }}>
    {src
      ? <><img src={src} alt={alt} /><div className="img-block-glow" /></>
      : <div className="img-placeholder">
          <Ico d={P.img} s={48} />
          <span>{alt}</span>
        </div>
    }
  </div>
);

export default function CRMByposs() {
  return (
    <>
      <style>{css}</style>
      <div className="page">

        {/* ══════════════════════════════
            HERO
        ══════════════════════════════ */}
        <section style={{ padding: "120px 32px 0" }}>
          <div className="wrap">
            <div className="two-col" style={{ gap: 56, alignItems: "flex-start" }}>

              {/* LEFT */}
              <div>
                <div className="badge"><span className="badge-dot" /> Byposs CRM</div>
                <h1 className="d1">The AI-Powered<br /><em>Deal Closing Engine</em><br />for Modern Sales Teams</h1>
                <p className="lead">
                  Stop managing leads. Start closing deals faster. Byposs CRM is built as a deal
                  acceleration platform — capturing, nurturing, and converting leads into revenue
                  with speed and precision.
                </p>
                <p className="body" style={{ marginTop: 16, maxWidth: 560 }}>
                  Most CRMs track data. Byposs drives conversions. From first contact to final close,
                  no opportunity is ever missed.
                </p>
              </div>

              {/* RIGHT — Hero image */}
              <div>
                <Img src="/images/crm-hero.png" alt="CRM Dashboard Image" h={480} />
              </div>
            </div>
          </div>
        </section>

        <div className="div" />

        {/* ══════════════════════════════
            FREE LEAD ENGINE
        ══════════════════════════════ */}
        <section className="sec">
          <div className="wrap">
            <div className="two-col">
              <div>
                <div className="eyebrow">Zero Cost. Full Power.</div>
                <h2 className="h2">Start Closing Deals.<br /><em>Free Forever.</em></h2>
                <p className="body" style={{ marginBottom: 8 }}>
                  Byposs gives you lead management completely free forever — so you can build your
                  pipeline from day one with zero investment, zero risk.
                </p>
                <p className="body">
                  Especially valuable for startups and growing businesses looking for a
                  cost-effective CRM that scales as they do.
                </p>
                <ul className="check-list">
                  {[
                    "Unlimited lead capture and storage",
                    "Lead status tracking and pipeline visibility",
                    "Follow-up scheduling and reminders",
                    "Centralized lead database",
                    "Basic sales insights and conversion monitoring",
                  ].map((t, i) => <li key={i}><Ck />{t}</li>)}
                </ul>
                <p className="caption" style={{ marginTop: 20, fontStyle: "italic" }}>
                  No subscription. No limitations. Start building your pipeline today.
                </p>
              </div>

              {/* Right image */}
              <Img src="/images/crm-free-leads.png" alt="Free Lead Management Image" />
            </div>
          </div>
        </section>

        <div className="div" />

        {/* ══════════════════════════════
            6-FEATURE CARDS
        ══════════════════════════════ */}
        <section className="sec">
          <div className="wrap">
            <div className="eyebrow">AI-Powered Deal Closing System</div>
            <h2 className="h2" style={{ maxWidth: 600 }}>
              Smart CRM That Works Like<br /><em>a Sales Assistant</em>
            </h2>
            <p className="body" style={{ maxWidth: 560, marginBottom: 36 }}>
              Byposs uses intelligent workflows and automation to guide your team toward
              faster deal closure — every feature designed around one outcome: more revenue.
            </p>
            <div className="grid-3">
              {[
                { icon: "target", title: "Smart Lead Prioritization", desc: "Focus your sales energy on the leads most likely to convert with better visibility, scoring logic, and pipeline clarity." },
                { icon: "bell", title: "Automated Follow-Ups", desc: "Never miss a touchpoint. Byposs automates reminders, actions, and timing so every deal keeps moving forward." },
                { icon: "funnel", title: "Sales Pipeline Intelligence", desc: "Track deals across every stage, spot bottlenecks instantly, and identify where momentum is slowing down." },
                { icon: "bar", title: "Real-Time Sales Insights", desc: "See what's working, what's not, and where your team should focus next to improve revenue outcomes." },
                { icon: "call", title: "Call Tracking & Recording", desc: "Monitor every call, record conversations for quality, and analyze communication for better conversions." },
                { icon: "kanban", title: "Kanban Deal Management", desc: "Visualize your pipeline with drag-and-drop deal movement from first contact through to closure." },
              ].map((c, i) => (
                <div className="card" key={i}>
                  <div className="card-icon"><Ico d={P[c.icon]} s={20} /></div>
                  <div className="h3" style={{ marginBottom: 0 }}>{c.title}</div>
                  <p className="caption">{c.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="div" />

        {/* ══════════════════════════════
            SALES AUTOMATION — two-col with image
        ══════════════════════════════ */}
        <section className="sec">
          <div className="wrap">
            <div className="two-col-rev">
              {/* Left image */}
              <Img src="/images/crm-automation.png" alt="Sales Automation Image" />

              <div>
                <div className="eyebrow">Sales Automation That Converts</div>
                <h2 className="h2">Remove Manual Work.<br /><em>Increase Conversions.</em></h2>
                <p className="body" style={{ marginBottom: 16 }}>
                  Your team shouldn't waste time on repetitive tasks. Byposs automates the entire
                  process so your sales reps can focus on what matters — closing deals.
                </p>
                <p className="body" style={{ marginBottom: 20 }}>
                  Intelligent workflows, reminders, and visibility systems guide your team toward
                  faster deal closure without adding process friction.
                </p>

                {/* Two micro-cards */}
                <div className="grid-2" style={{ marginTop: 0 }}>
                  <div style={{ background:"var(--card-bg)", border:"1px solid var(--card-border)", borderRadius:14, padding:"18px 20px" }}>
                    <p style={{ fontSize:13, fontWeight:600, color:"#fff", marginBottom:10 }}>Automates</p>
                    {["Lead assignments","Follow-ups & reminders","Workflow triggers","Deal stage movement"].map((t,i) => <div key={i} style={{ display:"flex",gap:9,alignItems:"center",marginBottom:8 }}><Ck /><span style={{ fontSize:13,color:"var(--text)" }}>{t}</span></div>)}
                  </div>
                  <div style={{ background:"var(--card-bg)", border:"1px solid var(--card-border)", borderRadius:14, padding:"18px 20px" }}>
                    <p style={{ fontSize:13, fontWeight:600, color:"#fff", marginBottom:10 }}>Intelligence</p>
                    {["Missed follow-up recovery","Engagement tracking","Funnel drop-off detection","AI analysis reports"].map((t,i) => <div key={i} style={{ display:"flex",gap:9,alignItems:"center",marginBottom:8 }}><Ck /><span style={{ fontSize:13,color:"var(--text)" }}>{t}</span></div>)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="div" />

        {/* ══════════════════════════════
            DIFFERENTIATORS — detailed list + image
        ══════════════════════════════ */}
        <section className="sec">
          <div className="wrap">
            <div className="two-col">
              <div>
                <div className="eyebrow">Why Byposs CRM Is Different</div>
                <h2 className="h2">Built to Close Deals.<br /><em>Not Just Manage Data.</em></h2>
                <p className="body" style={{ marginBottom: 24 }}>
                  Most CRM platforms store information. Byposs is designed to convert leads into
                  revenue — through automation, visibility, and deal-closing discipline.
                </p>

                {[
                  { icon: "upload", title: "Bulk Lead Import & Multi-Channel Collection", desc: "Import from Excel, CSV, databases, websites, forms, and APIs. Centralized, unified, actionable." },
                  { icon: "call", title: "Lead Call Tracking & Recording", desc: "Track every call, record conversations, analyze communication for better conversions and team training." },
                  { icon: "mobile", title: "Mobile App – Sell Anywhere", desc: "Manage leads, track deals, and update follow-ups on the go. Sales never stop, wherever your team is." },
                  { icon: "cpu", title: "AI-Based Custom Analysis Reports", desc: "AI-driven sales analysis, custom performance reports, and conversion tracking insights." },
                  { icon: "funnel", title: "Funnel Tracking – Know Where You Lose Deals", desc: "Visual funnel, stage-wise conversion analysis, bottleneck identification, process optimization." },
                  { icon: "shield", title: "Custom Status & Role-Based Access", desc: "Create custom deal stages, define role-based access, and control visibility across your team." },
                ].map((f, i) => (
                  <div className="feat-row" key={i}>
                    <div className="feat-row-icon"><Ico d={P[f.icon]} s={18} /></div>
                    <div>
                      <div className="feat-row-title">{f.title}</div>
                      <div className="feat-row-desc">{f.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <Img src="/images/crm-difference.png" alt="CRM Differentiator Image" h={640} />
            </div>
          </div>
        </section>

        <div className="div" />

        {/* ══════════════════════════════
            AUDIENCE + CLOUD — two cards side by side
        ══════════════════════════════ */}
        <section className="sec">
          <div className="wrap">
            <div className="eyebrow">Who Is It For</div>
            <h2 className="h2" style={{ marginBottom: 32 }}>From <em>Startup Hustle</em> to Enterprise Scale</h2>
            <div className="grid-2">
              <div className="card" style={{ gap: 16 }}>
                <div className="card-icon"><Ico d={P.users} s={20} /></div>
                <div className="h3">Built for High-Growth Teams</div>
                <p className="caption">No matter your stage, Byposs adapts to your growth and gives teams the systems needed to manage real revenue operations.</p>
                <ul className="check-list" style={{ marginTop: 4 }}>
                  {["Startups building their first sales pipeline","Sales teams managing multiple deals","Agencies handling client leads","Enterprises scaling revenue operations"].map((t,i) => <li key={i}><Ck />{t}</li>)}
                </ul>
              </div>
              <div className="card" style={{ gap: 16 }}>
                <div className="card-icon"><Ico d={P.cloud} s={20} /></div>
                <div className="h3">Cloud + Speed + Reliability</div>
                <p className="caption">Byposs is a fully cloud-based CRM platform built to keep your sales team connected, productive, and responsive — anywhere in the world.</p>
                <ul className="check-list" style={{ marginTop: 4 }}>
                  {["Access from any device, anytime","Real-time updates across your team","Secure, enterprise-grade infrastructure","High-performance, always-on system"].map((t,i) => <li key={i}><Ck />{t}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <div className="div" />

        {/* ══════════════════════════════
            WHY BYPOSS WINS + image
        ══════════════════════════════ */}
        <section className="sec">
          <div className="wrap">
            <div className="two-col-rev">
              <Img src="/images/crm-results.png" alt="CRM Results Image" />
              <div>
                <div className="eyebrow">Why Byposs CRM Wins</div>
                <h2 className="h2">Built for Results,<br /><em>Not Just Management</em></h2>
                <p className="body" style={{ marginBottom: 20 }}>
                  Most tools help teams manage data. Byposs helps teams close deals — with faster
                  workflows, stronger follow-up systems, and a revenue-first product design.
                </p>
                <ul className="check-list">
                  {["Free lead management forever","AI-ready sales automation","Faster deal closing workflows","Simple and powerful interface","Scalable for growing teams","Built for India and global markets"].map((t,i) => <li key={i}><Ck />{t}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <div className="div" />

        {/* ══════════════════════════════
            COMPARISON — Byposs vs Others
        ══════════════════════════════ */}
        <section className="sec">
          <div className="wrap">
            <div className="eyebrow">Compared to Other CRMs</div>
            <h2 className="h2" style={{ marginBottom: 8 }}>This Is Not a CRM.<br />This Is a <em>Revenue System.</em></h2>
            <p className="body" style={{ maxWidth: 560, marginBottom: 32 }}>
              Traditional CRM platforms are built to store information. Byposs is built to convert
              leads into revenue through automation, visibility, and deal-closing discipline.
            </p>

            <div className="compare-pair">
              <div className="cmp-box cmp-bad">
                <div className="cmp-head">Most CRMs</div>
                <ul className="cmp-list">
                  {["Focus on data storage only","Complex, costly setup","Expensive from day one","Limited automation capabilities","No follow-up intelligence","Static dashboards with no action"].map((t,i) => <li key={i}><Xk />{t}</li>)}
                </ul>
              </div>
              <div className="cmp-box cmp-good">
                <div className="cmp-head">Byposs CRM</div>
                <ul className="cmp-list">
                  {["Focused entirely on deal closing","Free to start — no barrier","Automation-driven by design","Built for real sales teams","Smart follow-up recovery system","Revenue-first product design"].map((t,i) => <li key={i}><Ck />{t}</li>)}
                </ul>
              </div>
            </div>

            {/* Diff table */}
            <div className="accent-block" style={{ marginTop: 32 }}>
              <p style={{ fontSize:12, fontWeight:700, letterSpacing:".12em", textTransform:"uppercase", color:"var(--green)", marginBottom:20 }}>The Simple Difference</p>
              {[
                { label: "Goal", other: "Manage Data", byposs: "Close Deals" },
                { label: "Entry Cost", other: "Paid from day one", byposs: "Free forever lead management" },
                { label: "Automation", other: "Limited, manual setup", byposs: "Intelligent, built-in workflows" },
                { label: "Follow-Up", other: "Manual reminders only", byposs: "Auto-recovery + missed alerts" },
                { label: "Analytics", other: "Static reports", byposs: "AI-based custom analysis" },
                { label: "Design Focus", other: "Data storage first", byposs: "Revenue outcome first" },
              ].map((r, i) => (
                <div className="diff-row" key={i}>
                  <div className="diff-label">{r.label}</div>
                  <div className="diff-other">✗ {r.other}</div>
                  <div className="diff-byposs">✓ {r.byposs}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="div" />

        {/* ══════════════════════════════
            SEO / SEARCH POSITIONING
        ══════════════════════════════ */}
        <section className="sec-sm">
          <div className="wrap">
            <div className="eyebrow">Search Positioning</div>
            <h2 className="h2" style={{ marginBottom: 12 }}>Close Deals Faster with<br /><em>Intelligent CRM</em></h2>
            <p className="body" style={{ maxWidth: 560, marginBottom: 0 }}>
              Byposs CRM is an advanced AI-powered CRM software designed for lead management,
              sales automation, funnel tracking, analytics, and deal closing.
            </p>
            <div className="seo-strip">
              {["CRM for deal closing","sales automation CRM","AI CRM software India","lead conversion CRM","cloud CRM for sales teams","best CRM for startups 2026","CRM with automation and analytics","free CRM with lead management","CRM with call tracking and recording","sales pipeline automation software","deal tracking CRM system"].map((t,i) => (
                <span key={i} className="tag tag-neutral" style={{ fontSize:12 }}>{t}</span>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════
            CTA
        ══════════════════════════════ */}
        <div className="cta-wrap">
          <div className="cta-inner">
            <div className="eyebrow" style={{ justifyContent:"center" }}>Ready to Close More Deals?</div>
            <h2 className="h2" style={{ marginBottom: 16 }}>
              Turn Leads into Revenue<br />with <em>Byposs</em>
            </h2>
            <p className="body" style={{ maxWidth: 520, margin: "0 auto 12px", textAlign:"center" }}>
              Start using Byposs CRM today and transform your sales process. Capture leads for
              free, automate your pipeline, and close deals faster with a platform built for
              real sales outcomes.
            </p>
            <p className="caption" style={{ textAlign:"center" }}>
              Capture leads. Follow up better. Close more deals. All in one platform.
            </p>
            <div className="tag-row">
              {["Your Sales Team's Secret Weapon","From Lead to Closure Simplified","Deal Closing CRM","Free Forever Lead Management","AI-Powered Sales Engine"].map((t,i) => (
                <span key={i} className="tag">{t}</span>
              ))}
            </div>
          </div>
        </div>

      </div>
    </>
  );
}