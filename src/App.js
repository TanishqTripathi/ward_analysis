import { useState, useEffect, useCallback, useRef } from "react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  Tooltip, Cell, LineChart, Line, CartesianGrid, Legend
} from "recharts";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const STORAGE_KEY = "ward_app_v4";
const VIEWS = { DASHBOARD: "dashboard", FORM: "form", PROFILE: "profile", COMPARE: "compare", ANALYTICS: "analytics" };
const STATUS_OPTIONS = [
  { value: "active",    label: "Active",   color: "#00e5a0" },
  { value: "dropped",   label: "Dropped",  color: "#ff6b6b" },
  { value: "won",       label: "Won",      color: "#f5c542" },
  { value: "lost",      label: "Lost",     color: "#6b7fa3" },
  { value: "undecided", label: "Undecided",color: "#a78bfa" },
];
const SORT_OPTIONS = [
  { value: "score_desc", label: "Score ↓" },
  { value: "score_asc",  label: "Score ↑" },
  { value: "name_asc",   label: "Name A-Z" },
  { value: "name_desc",  label: "Name Z-A" },
  { value: "voters_desc",label: "Voters ↓" },
  { value: "ward_asc",   label: "Ward A-Z" },
  { value: "added_desc", label: "Newest" },
  { value: "added_asc",  label: "Oldest" },
];
const PARTY_COLORS = ["#00e5a0","#4fc3f7","#f5c542","#fb7185","#a78bfa","#ffa07a","#ff6b6b","#67e8f9"];

const INITIAL_FORM = {
  name:"", party:"", ward:"", voters:"", phone:"", email:"", address:"",
  water:3, road:3, sanitation:3, verifier:3, network:10,
  notes:"", experience:3, popularity:3,
  status:"active", electionDate:"", tags:"",
};

const DICT = {
  en: {
    title: "Ward Analytics",
    subtitle: "Election Intelligence",
    dashboard: "Dashboard",
    analytics: "Analytics",
    compare: "Compare",
    newCandidate: "New Candidate",
    editCandidate: "Edit Candidate",
    fillDetails: "Fill details to evaluate viability",
    basicInfo: "Basic Info",
    fullName: "Full Name *",
    party: "Party / Affiliation",
    ward: "Ward / Constituency",
    voters: "Registered Voters",
    date: "Election Date",
    phone: "Phone",
    email: "Email",
    address: "Address / Area",
    statusTags: "Status & Tags",
    issueCompetency: "Issue Competency",
    water: "Water Access",
    road: "Road Infrastructure",
    sanitation: "Sanitation",
    fieldBackground: "Field & Background",
    verifier: "Verifier Rating",
    network: "Network Score",
    experience: "Experience Level",
    popularity: "Popularity",
    notes: "Notes",
    livePreview: "Live Preview",
    save: "✓ Save Candidate",
    update: "✓ Update Candidate",
    search: "🔍 Search name, party, ward...",
    clearAll: "Clear All",
    addCandidate: "+ Add Candidate",
    add: "+ Add",
    noCandidates: "No Candidates Yet",
    topScore: "Top Score",
    active: "Active",
    total: "Total"
  },
  hi: {
    title: "वार्ड एनालिटिक्स",
    subtitle: "चुनाव खुफिया",
    dashboard: "डैशबोर्ड",
    analytics: "एनालिटिक्स",
    compare: "तुलना",
    newCandidate: "नया उम्मीदवार",
    editCandidate: "उम्मीदवार संपादित करें",
    fillDetails: "व्यवहार्यता का मूल्यांकन करने के लिए विवरण भरें",
    basicInfo: "मूल जानकारी",
    fullName: "पूरा नाम *",
    party: "पार्टी / संबद्धता",
    ward: "वार्ड / निर्वाचन क्षेत्र",
    voters: "पंजीकृत मतदाता",
    date: "चुनाव की तारीख",
    phone: "फ़ोन",
    email: "ईमेल",
    address: "पता / क्षेत्र",
    statusTags: "स्थिति और टैग",
    issueCompetency: "मुद्दा क्षमता",
    water: "पानी की पहुंच",
    road: "सड़क का बुनियादी ढांचा",
    sanitation: "स्वच्छता",
    fieldBackground: "क्षेत्र और पृष्ठभूमि",
    verifier: "सत्यापनकर्ता रेटिंग",
    network: "नेटवर्क स्कोर",
    experience: "अनुभव स्तर",
    popularity: "लोकप्रियता",
    notes: "टिप्पणियाँ",
    livePreview: "लाइव प्रीव्यू",
    save: "✓ उम्मीदवार सहेजें",
    update: "✓ उम्मीदवार अपडेट करें",
    search: "🔍 नाम, पार्टी, वार्ड खोजें...",
    clearAll: "सभी साफ़ करें",
    addCandidate: "+ उम्मीदवार जोड़ें",
    add: "+ जोड़ें",
    noCandidates: "अभी कोई उम्मीदवार नहीं",
    topScore: "शीर्ष स्कोर",
    active: "सक्रिय",
    total: "कुल"
  }
};

// ─── SCORING ─────────────────────────────────────────────────────────────────
function calcScore(f) {
  const voters = parseInt(f.voters) || 0;
  const issueScore = Math.round(((f.water + f.road + f.sanitation) / 15) * 25);
  const voterScore = voters > 5000 ? 15 : voters > 3000 ? 10 : voters > 1000 ? 7 : 4;
  const fieldScore = f.verifier * 4;
  const expScore   = f.experience * 2;
  const popScore   = f.popularity * 2;
  return Math.min(100, issueScore + voterScore + fieldScore + f.network + expScore + popScore);
}

function getBreakdown(f) {
  const voters = parseInt(f.voters) || 0;
  return {
    issues:     Math.round(((f.water + f.road + f.sanitation) / 15) * 25),
    voters:     voters > 5000 ? 15 : voters > 3000 ? 10 : voters > 1000 ? 7 : 4,
    field:      f.verifier * 4,
    network:    f.network,
    experience: f.experience * 2,
    popularity: f.popularity * 2,
  };
}

function getTier(score) {
  if (score >= 80) return { label:"Elite",       color:"#00e5a0", bg:"#00e5a015", rank:4 };
  if (score >= 65) return { label:"Strong",      color:"#4fc3f7", bg:"#4fc3f715", rank:3 };
  if (score >= 50) return { label:"Competitive", color:"#f5c542", bg:"#f5c54215", rank:2 };
  return              { label:"Weak",        color:"#ff6b6b", bg:"#ff6b6b15", rank:1 };
}

function getStatusMeta(status) {
  return STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];
}

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const diff = new Date(dateStr) - new Date();
  return Math.ceil(diff / 86400000);
}

function avatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return PARTY_COLORS[Math.abs(hash) % PARTY_COLORS.length];
}

function initials(name) {
  return name.split(" ").slice(0,2).map(w => w[0]?.toUpperCase()).join("");
}

function sortCandidates(list, sort) {
  const s = [...list];
  switch(sort) {
    case "score_asc":   return s.sort((a,b) => a.score - b.score);
    case "name_asc":    return s.sort((a,b) => a.name.localeCompare(b.name));
    case "name_desc":   return s.sort((a,b) => b.name.localeCompare(a.name));
    case "voters_desc": return s.sort((a,b) => (parseInt(b.voters)||0) - (parseInt(a.voters)||0));
    case "ward_asc":    return s.sort((a,b) => (a.ward||"").localeCompare(b.ward||""));
    case "added_asc":   return s.sort((a,b) => a.id - b.id);
    case "added_desc":  return s.sort((a,b) => b.id - a.id);
    default:            return s.sort((a,b) => b.score - a.score);
  }
}

// ─── RADAR DATA ───────────────────────────────────────────────────────────────
function radarData(c) {
  return [
    { subject:"Water",      value:c.water*20, full:100 },
    { subject:"Road",       value:c.road*20,  full:100 },
    { subject:"Sanitation", value:c.sanitation*20, full:100 },
    { subject:"Experience", value:c.experience*20, full:100 },
    { subject:"Popularity", value:c.popularity*20, full:100 },
    { subject:"Network",    value:Math.round((c.network/20)*100), full:100 },
  ];
}

// ─── EXPORT / IMPORT ─────────────────────────────────────────────────────────
function exportJSON(candidates) {
  const blob = new Blob([JSON.stringify(candidates, null, 2)], { type:"application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ward-analytics-${Date.now()}.json`;
  a.click();
}

function exportCSV(candidates) {
  const headers = ["Name","Party","Ward","Voters","Score","Tier","Status","Water","Road","Sanitation","Experience","Popularity","Network","Verifier","Phone","Email","Notes"];
  const rows = candidates.map(c => [
    c.name, c.party||"", c.ward||"", c.voters||"", c.score, c.tier, c.status||"active",
    c.water, c.road, c.sanitation, c.experience, c.popularity, c.network, c.verifier,
    c.phone||"", c.email||"",
    `"${(c.notes||"").replace(/"/g,'""')}"`
  ]);
  const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const blob = new Blob([csv], { type:"text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ward-analytics-${Date.now()}.csv`;
  a.click();
}

function printReport(candidates) {
  const win = window.open("","_blank");
  const rows = candidates.map((c,i) => {
    const tier = getTier(c.score);
    const st = getStatusMeta(c.status||"active");
    return `<tr>
      <td>#${i+1}</td><td><strong>${c.name}</strong></td>
      <td>${c.party||"—"}</td><td>${c.ward||"—"}</td>
      <td style="color:${tier.color};font-weight:800">${c.score}</td>
      <td style="color:${tier.color}">${tier.label}</td>
      <td style="color:${st.color}">${st.label}</td>
      <td>${c.voters?parseInt(c.voters).toLocaleString():"—"}</td>
    </tr>`;
  }).join("");
  win.document.write(`<!DOCTYPE html><html><head><title>Ward Election Report</title>
  <style>
    body{font-family:Georgia,serif;padding:40px;color:#111;max-width:1000px;margin:0 auto;}
    h1{font-size:26px;margin-bottom:4px;}
    .sub{color:#666;font-size:13px;margin-bottom:30px;}
    table{width:100%;border-collapse:collapse;font-size:13px;}
    th{text-align:left;padding:10px 12px;background:#f0f0f0;font-size:11px;text-transform:uppercase;letter-spacing:1px;border-bottom:2px solid #ddd;}
    td{padding:10px 12px;border-bottom:1px solid #eee;}
    tr:hover td{background:#fafafa;}
    .footer{margin-top:40px;color:#999;font-size:12px;border-top:1px solid #eee;padding-top:20px;}
    @media print{body{padding:20px;}}
  </style></head><body>
  <h1>🗳️ Ward Election Analytics Report</h1>
  <p class="sub">Generated: ${new Date().toLocaleDateString("en-US",{weekday:"long",year:"numeric",month:"long",day:"numeric"})} · ${candidates.length} Candidates</p>
  <table><thead><tr><th>#</th><th>Name</th><th>Party</th><th>Ward</th><th>Score</th><th>Tier</th><th>Status</th><th>Voters</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <div class="footer">Ward Analytics Dashboard · Confidential Election Intelligence</div>
  </body></html>`);
  win.document.close(); win.print();
}

// ─── AI ───────────────────────────────────────────────────────────────────────
async function fetchAIRecommendation(candidate) {
  const breakdown = getBreakdown(candidate);
  const tier = getTier(candidate.score);
  const prompt = `You are an expert political campaign analyst. Analyze this ward election candidate and give a crisp, actionable recommendation.

Candidate: ${candidate.name}
Party: ${candidate.party || "Independent"}
Ward: ${candidate.ward || "Unknown"}
Registered Voters: ${candidate.voters || "Unknown"}
Score: ${candidate.score}/100 (${tier.label} tier)
Status: ${candidate.status || "active"}
Tags: ${candidate.tags || "None"}

Score Breakdown:
- Issue Competency (Water/Road/Sanitation): ${breakdown.issues}/25
- Voter Base Score: ${breakdown.voters}/15
- Field/Verifier Score: ${breakdown.field}/20
- Network Score: ${breakdown.network}/20
- Experience: ${breakdown.experience}/10
- Popularity: ${breakdown.popularity}/10

Water: ${candidate.water}/5, Road: ${candidate.road}/5, Sanitation: ${candidate.sanitation}/5
Experience: ${candidate.experience}/5, Popularity: ${candidate.popularity}/5
Notes: ${candidate.notes || "None"}

Respond ONLY in this JSON format (no markdown, no backticks):
{
  "verdict": "one sentence overall verdict",
  "strengths": ["strength 1","strength 2","strength 3"],
  "weaknesses": ["weakness 1","weakness 2"],
  "strategy": "2-3 sentence campaign strategy",
  "winChance": "Low/Medium/High/Very High",
  "keyAdvice": "single most important piece of advice",
  "riskFactors": ["risk 1","risk 2"],
  "nextSteps": ["step 1","step 2","step 3"]
}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({
      model:"claude-sonnet-4-20250514",
      max_tokens:1200,
      messages:[{role:"user",content:prompt}]
    })
  });
  const data = await res.json();
  const text = data.content?.map(b=>b.text||"").join("") || "";
  return JSON.parse(text.replace(/```json|```/g,"").trim());
}

// ─── CSS ──────────────────────────────────────────────────────────────────────
const buildCSS = (theme) => `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  :root{
    --bg:${theme==="light"?"#f4f5f7":"#08090f"};
    --bg2:${theme==="light"?"#ffffff":"#0d0f1a"};
    --bg3:${theme==="light"?"#eef0f5":"#10121e"};
    --border:${theme==="light"?"#dde1ec":"#1a1e30"};
    --border2:${theme==="light"?"#c8cedd":"#1e2640"};
    --text:${theme==="light"?"#1a2035":"#e2e8f0"};
    --text2:${theme==="light"?"#4a5578":"#6b7fa3"};
    --text3:${theme==="light"?"#8896b0":"#2d3a5a"};
    --accent:#00e5a0;
    --accent2:#00b87a;
  }
  body{background:var(--bg);font-family:'DM Sans',sans-serif;color:var(--text);transition:background .3s,color .3s;}
  ::-webkit-scrollbar{width:3px;}
  ::-webkit-scrollbar-track{background:var(--bg);}
  ::-webkit-scrollbar-thumb{background:var(--border2);border-radius:2px;}
  input[type=range]{-webkit-appearance:none;width:100%;height:3px;border-radius:2px;background:var(--border2);outline:none;}
  input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;cursor:pointer;border:2px solid var(--bg);}
  input,textarea,select{background:var(--bg2);border:1px solid var(--border2);border-radius:8px;padding:11px 14px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;outline:none;width:100%;transition:border-color .2s,background .3s;}
  input:focus,textarea:focus,select:focus{border-color:var(--accent);}
  input::placeholder,textarea::placeholder{color:var(--text3);}
  textarea{resize:vertical;min-height:80px;}
  .btn{font-family:'Syne',sans-serif;font-weight:700;font-size:12px;letter-spacing:.8px;padding:9px 18px;border-radius:8px;border:none;cursor:pointer;transition:all .18s;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}
  .btn-green{background:linear-gradient(135deg,#00e5a0,#00b87a);color:#08090f;}
  .btn-green:hover{opacity:.88;transform:translateY(-1px);}
  .btn-green:disabled{opacity:.45;transform:none;cursor:not-allowed;}
  .btn-ghost{background:transparent;border:1px solid var(--border2);color:var(--text2);}
  .btn-ghost:hover{border-color:#00e5a060;color:#00e5a0;}
  .btn-red{background:transparent;border:1px solid #ff6b6b30;color:#ff6b6b80;}
  .btn-red:hover{border-color:#ff6b6b;color:#ff6b6b;}
  .btn-blue{background:linear-gradient(135deg,#4fc3f7,#2196f3);color:#08090f;}
  .btn-blue:hover{opacity:.88;}
  .btn-sm{padding:6px 12px;font-size:11px;}
  .card{background:var(--bg3);border:1px solid var(--border);border-radius:14px;padding:22px;transition:background .3s,border-color .2s;}
  .tag{font-family:'Syne',sans-serif;font-size:10px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;padding:3px 9px;border-radius:20px;}
  .nav-item{font-family:'Syne',sans-serif;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:7px 14px;border-radius:8px;cursor:pointer;transition:all .2s;border:none;background:transparent;color:var(--text2);display:flex;align-items:center;gap:5px;}
  .nav-item:hover{color:var(--text);background:var(--border);}
  .nav-item.active{color:#00e5a0;background:#00e5a012;}
  @keyframes fadeUp{from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);}}
  @keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
  @keyframes spin{to{transform:rotate(360deg);}}
  @keyframes pulse{0%,100%{opacity:1;}50%{opacity:.5;}}
  .animate{animation:fadeUp .35s ease both;}
  .hover-card{transition:transform .2s,box-shadow .2s,border-color .2s;}
  .hover-card:hover{transform:translateY(-2px);box-shadow:0 10px 36px rgba(0,229,160,.06);}
  .chip{display:inline-flex;align-items:center;gap:4px;background:var(--border);border-radius:20px;padding:2px 9px;font-size:11px;color:var(--text2);font-family:'DM Sans',sans-serif;}
  .chip .remove{cursor:pointer;opacity:.6;font-size:13px;line-height:1;}
  .chip .remove:hover{opacity:1;color:#ff6b6b;}
  .kbd{font-family:'DM Sans',sans-serif;font-size:10px;background:var(--border);border-radius:4px;padding:1px 5px;color:var(--text2);}
  @media(max-width:640px){
    .hide-mobile{display:none!important;}
    .grid-2{grid-template-columns:1fr!important;}
    .grid-4{grid-template-columns:1fr 1fr!important;}
    .nav-label{display:none;}
  }
  @media print{
    .no-print{display:none!important;}
    body{background:#fff;color:#000;}
    .card{border:1px solid #ddd;background:#fff;}
  }
`;

// ─── MICRO COMPONENTS ────────────────────────────────────────────────────────
function ScoreRing({ score, size=88 }) {
  const tier = getTier(score);
  const r = size/2 - 7;
  const circ = 2*Math.PI*r;
  const dash = (score/100)*circ;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--border2)" strokeWidth="6"/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={tier.color} strokeWidth="6"
        strokeDasharray={`${dash} ${circ-dash}`} strokeDashoffset={circ/4} strokeLinecap="round"
        style={{transition:"stroke-dasharray 1s ease"}}/>
      <text x={size/2} y={size/2-3} textAnchor="middle" fill="var(--text)" fontSize={size>70?16:12} fontWeight="800" fontFamily="Syne,sans-serif">{score}</text>
      <text x={size/2} y={size/2+12} textAnchor="middle" fill={tier.color} fontSize="7" fontFamily="Syne,sans-serif" letterSpacing="1">PTS</text>
    </svg>
  );
}

function Avatar({ name, size=44 }) {
  const color = avatarColor(name);
  const init = initials(name);
  return (
    <div style={{width:size,height:size,borderRadius:"50%",background:`${color}25`,
      border:`2px solid ${color}50`,display:"flex",alignItems:"center",justifyContent:"center",
      fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:size*0.33,color,flexShrink:0}}>
      {init}
    </div>
  );
}

function Slider({ label, icon, value, min=1, max=5, color="#00e5a0", onChange }) {
  return (
    <div style={{marginBottom:14}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
        <span style={{color:"var(--text2)",fontSize:12,fontFamily:"'Syne',sans-serif",letterSpacing:.4}}>{icon} {label}</span>
        <span style={{color,fontWeight:700,fontSize:13,fontFamily:"'Syne',sans-serif"}}>{value}<span style={{color:"var(--text3)",fontWeight:400}}>/{max}</span></span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={e=>onChange(+e.target.value)}/>
      <style>{`input[type=range]::-webkit-slider-thumb{background:${color};}`}</style>
    </div>
  );
}

function Toast({ msg, type }) {
  const bg = type==="error"?"#ff6b6b":type==="info"?"#4fc3f7":type==="warn"?"#f5c542":"#00e5a0";
  return (
    <div style={{position:"fixed",top:20,right:20,zIndex:3000,background:bg,
      color:"#08090f",padding:"11px 18px",borderRadius:10,maxWidth:320,
      fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:12,letterSpacing:.5,
      boxShadow:"0 8px 32px rgba(0,0,0,.4)",animation:"fadeUp .3s ease",display:"flex",alignItems:"center",gap:8}}>
      <span>{msg}</span>
    </div>
  );
}

function Modal({ title, children, onClose, width=460 }) {
  useEffect(() => {
    const h = e => { if(e.key==="Escape") onClose(); };
    window.addEventListener("keydown",h);
    return () => window.removeEventListener("keydown",h);
  }, [onClose]);
  return (
    <div style={{position:"fixed",inset:0,zIndex:2000,background:"rgba(8,9,15,.85)",
      display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(8px)",animation:"fadeIn .2s ease"}}
      onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:16,
        padding:28,maxWidth:width,width:"94%",maxHeight:"88vh",overflowY:"auto",animation:"fadeUp .25s ease"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:17}}>{title}</div>
          <button onClick={onClose} style={{background:"none",border:"none",color:"var(--text2)",
            cursor:"pointer",fontSize:20,lineHeight:1,padding:4}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color="#00e5a0", sub, onClick }) {
  return (
    <div className="card" style={{textAlign:"center",cursor:onClick?"pointer":"default"}} onClick={onClick}>
      <div style={{fontSize:24,marginBottom:6}}>{icon}</div>
      <div style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,color,lineHeight:1}}>{value}</div>
      <div style={{color:"var(--text2)",fontSize:10,textTransform:"uppercase",letterSpacing:1.5,fontFamily:"'Syne',sans-serif",marginTop:4}}>{label}</div>
      {sub && <div style={{color:"var(--text3)",fontSize:11,marginTop:4}}>{sub}</div>}
    </div>
  );
}

function CountdownBadge({ dateStr }) {
  const days = daysUntil(dateStr);
  if (days === null) return null;
  const color = days < 0 ? "#6b7fa3" : days < 7 ? "#ff6b6b" : days < 30 ? "#f5c542" : "#00e5a0";
  const label = days < 0 ? `${Math.abs(days)}d ago` : days === 0 ? "TODAY" : `${days}d left`;
  return (
    <span className="tag" style={{background:`${color}20`,color,border:`1px solid ${color}40`}}>
      🗓 {label}
    </span>
  );
}

function TagChips({ value, onChange }) {
  const [input, setInput] = useState("");
  const tags = value ? value.split(",").map(t=>t.trim()).filter(Boolean) : [];
  const add = () => {
    const t = input.trim();
    if (!t || tags.includes(t)) { setInput(""); return; }
    onChange([...tags,t].join(","));
    setInput("");
  };
  const remove = (tag) => onChange(tags.filter(t=>t!==tag).join(","));
  return (
    <div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:8}}>
        {tags.map(t => (
          <span key={t} className="chip">
            {t}<span className="remove" onClick={()=>remove(t)}>×</span>
          </span>
        ))}
      </div>
      <div style={{display:"flex",gap:8}}>
        <input placeholder="Add tag…" value={input} onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&add()} style={{flex:1}}/>
        <button className="btn btn-ghost btn-sm" onClick={add} type="button">Add</button>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [candidates, setCandidates] = useState([]);
  const [view, setView] = useState(VIEWS.DASHBOARD);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null); // null = new candidate
  const [activeId, setActiveId] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [filterTier, setFilterTier] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("score_desc");
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null);
  const [aiResult, setAiResult] = useState({});
  const [aiLoading, setAiLoading] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [editingNote, setEditingNote] = useState({});
  const [theme, setTheme] = useState("dark");
  const [lang, setLang] = useState("en");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const fileInputRef = useRef();

  const t = DICT[lang];

  // Load from backend
  useEffect(() => {
    fetch("http://localhost:8081/api/candidates")
      .then(res => res.json())
      .then(data => {
        setCandidates(data.sort((a,b)=>b.score-a.score));
      })
      .catch(err => console.error("Failed to fetch candidates from backend", err));

    try {
      const t = localStorage.getItem("ward_theme");
      if (t) setTheme(t);
    } catch {}
  }, []);

  const persist = (list) => {
    setCandidates(list);
  };

  const showToast = useCallback((msg, type="success") => {
    setToast({msg,type});
    setTimeout(()=>setToast(null),3000);
  }, []);

  const toggleTheme = () => {
    const next = theme==="dark"?"light":"dark";
    setTheme(next);
    localStorage.setItem("ward_theme",next);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const h = (e) => {
      if (e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"||e.target.tagName==="SELECT") return;
      if (e.key==="n"||e.key==="N") { openForm(null); }
      if (e.key==="Escape") { if(view===VIEWS.PROFILE||view===VIEWS.FORM) setView(VIEWS.DASHBOARD); }
      if (e.key==="?"||e.key==="/") { e.preventDefault(); setShowShortcuts(v=>!v); }
    };
    window.addEventListener("keydown",h);
    return ()=>window.removeEventListener("keydown",h);
  }, [view]);

  // ── CRUD ─────────────────────────────────────────────────────────────────────
  const openForm = (candidate) => {
    if (candidate) {
      setForm({...INITIAL_FORM,...candidate});
      setEditingId(candidate.id);
    } else {
      setForm(INITIAL_FORM);
      setEditingId(null);
    }
    setView(VIEWS.FORM);
  };

  const handleSubmit = () => {
    if (!form.name.trim()) { showToast("Candidate name is required","error"); return; }
    setSubmitting(true);
    
    const url = editingId ? `http://localhost:8081/api/candidates/${editingId}` : "http://localhost:8081/api/candidates";
    const method = editingId ? "PUT" : "POST";

    fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    })
    .then(res => res.json())
    .then(savedCandidate => {
      if (editingId) {
        const updated = candidates.map(c => c.id === editingId ? savedCandidate : c).sort((a,b)=>b.score-a.score);
        setCandidates(updated);
        showToast(`${savedCandidate.name} updated!`);
        setActiveId(editingId);
        setView(VIEWS.PROFILE);
      } else {
        const updated = [...candidates, savedCandidate].sort((a,b)=>b.score-a.score);
        setCandidates(updated);
        showToast(`${savedCandidate.name} added · Score: ${savedCandidate.score}`);
        setView(VIEWS.DASHBOARD);
      }
      setForm(INITIAL_FORM);
      setEditingId(null);
    })
    .catch(err => showToast("Error saving to backend", "error"))
    .finally(() => setSubmitting(false));
  };

  const deleteCandidate = (id) => {
    fetch(`http://localhost:8081/api/candidates/${id}`, { method: "DELETE" })
      .then(() => {
        setCandidates(candidates.filter(c=>c.id!==id));
        if(activeId===id){setActiveId(null);setView(VIEWS.DASHBOARD);}
        setCompareIds(prev=>prev.filter(x=>x!==id));
        setSelectedIds(prev=>prev.filter(x=>x!==id));
        setModal(null);
        showToast("Candidate removed");
      })
      .catch(err => showToast("Error deleting from backend", "error"));
  };

  const bulkDelete = () => {
    persist(candidates.filter(c=>!selectedIds.includes(c.id)));
    setCompareIds(prev=>prev.filter(x=>!selectedIds.includes(x)));
    const count = selectedIds.length;
    setSelectedIds([]);
    setModal(null);
    showToast(`${count} candidate${count>1?"s":""} removed`);
  };

  const updateStatus = (id, status) => {
    const candidateToUpdate = candidates.find(c => c.id === id);
    if (!candidateToUpdate) return;
    
    const updatedData = { ...candidateToUpdate, status };
    fetch(`http://localhost:8081/api/candidates/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedData)
    })
    .then(res => res.json())
    .then(saved => {
      const updated = candidates.map(c=>c.id===id ? saved : c);
      setCandidates(updated);
      showToast(`Status updated to ${status}`);
    });
  };

  const saveNote = (id, note) => {
    const candidateToUpdate = candidates.find(c => c.id === id);
    if (!candidateToUpdate) return;
    
    const updatedData = { ...candidateToUpdate, notes: note };
    fetch(`http://localhost:8081/api/candidates/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedData)
    })
    .then(res => res.json())
    .then(saved => {
      setCandidates(candidates.map(c=>c.id===id ? saved : c));
      setEditingNote({});
      showToast("Note saved");
    });
  };

  const toggleCompare = (id) => {
    setCompareIds(prev => {
      if(prev.includes(id)) return prev.filter(x=>x!==id);
      if(prev.length>=2){showToast("Max 2 for comparison","warn");return prev;}
      return [...prev,id];
    });
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  };

  // ── IMPORT ────────────────────────────────────────────────────────────────────
  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!Array.isArray(data)) throw new Error("Invalid format");
        const valid = data.filter(c=>c.name&&typeof c.score==="number");
        const merged = [...candidates];
        let added = 0;
        valid.forEach(c => {
          if(!merged.find(x=>x.id===c.id)){merged.push(c);added++;}
        });
        persist(merged.sort((a,b)=>b.score-a.score));
        showToast(`Imported ${added} candidates`);
      } catch {
        showToast("Invalid JSON file","error");
      }
    };
    reader.readAsText(file);
    e.target.value="";
  };

  const loadSampleData = () => {
    const samples = [
      { id: Date.now()+1, name: "Arjun Mehta", party: "BJP", ward: "Ward 42", voters: "8500", phone: "9876543210", email: "arjun@example.com", address: "Kalyan Nagar", water: 4, road: 3, sanitation: 4, verifier: 4, network: 15, notes: "Strong grassroots connection.", experience: 4, popularity: 4, status: "active", tags: "incumbent,strong-speaker", score: 82, tier: "Elite", createdAt: Date.now() },
      { id: Date.now()+2, name: "Priya Sharma", party: "INC", ward: "Ward 42", voters: "7200", phone: "9876543211", email: "priya@example.com", address: "Indira Nagar", water: 3, road: 2, sanitation: 3, verifier: 3, network: 12, notes: "Needs to improve road issues focus.", experience: 3, popularity: 4, status: "active", tags: "youth-leader", score: 65, tier: "Strong", createdAt: Date.now() },
      { id: Date.now()+3, name: "Rahul Verma", party: "AAP", ward: "Ward 42", voters: "5000", phone: "9876543212", email: "rahul@example.com", address: "JP Nagar", water: 5, road: 4, sanitation: 5, verifier: 2, network: 8, notes: "Good policy, but low field network.", experience: 2, popularity: 3, status: "competitive", tags: "new-face", score: 55, tier: "Competitive", createdAt: Date.now() }
    ];
    persist([...candidates, ...samples].sort((a,b)=>b.score-a.score));
    showToast("Loaded 3 sample candidates");
  };

  // ── AI ────────────────────────────────────────────────────────────────────────
  const runAI = async (candidate) => {
    const id = candidate.id;
    setAiLoading(p=>({...p,[id]:true}));
    try {
      const result = await fetchAIRecommendation(candidate);
      setAiResult(p=>({...p,[id]:result}));
      showToast("AI analysis complete!");
    } catch {
      showToast("AI analysis failed — check connectivity","error");
    }
    setAiLoading(p=>({...p,[id]:false}));
  };

  // ── FILTERING & SORTING ───────────────────────────────────────────────────────
  const filtered = sortCandidates(
    candidates.filter(c => {
      const q = search.toLowerCase();
      const matchSearch = !q || c.name.toLowerCase().includes(q) ||
        (c.party||"").toLowerCase().includes(q) ||
        (c.ward||"").toLowerCase().includes(q) ||
        (c.tags||"").toLowerCase().includes(q);
      const matchTier   = filterTier==="all"||c.tier===filterTier;
      const matchStatus = filterStatus==="all"||(c.status||"active")===filterStatus;
      return matchSearch && matchTier && matchStatus;
    }),
    sortBy
  );

  const activeCandidate = candidates.find(c=>c.id===activeId);
  const liveScore = calcScore(form);
  const liveTier  = getTier(liveScore);
  const liveBreak = getBreakdown(form);

  // ── ELECTION DATE (global) ────────────────────────────────────────────────────
  const globalElectionDate = candidates.find(c=>c.electionDate)?.electionDate || null;
  const electionDays = daysUntil(globalElectionDate);

  // ── PROFILE VIEW ──────────────────────────────────────────────────────────────
  const ProfileView = () => {
    const c = activeCandidate;
    if (!c) return null;
    const tier = getTier(c.score);
    const bd   = getBreakdown(c);
    const ai   = aiResult[c.id];
    const loading = aiLoading[c.id];
    const isEditingNote = editingNote[c.id] !== undefined;
    const st = getStatusMeta(c.status||"active");

    return (
      <div className="animate">
        {/* Header */}
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:24,flexWrap:"wrap"}}>
          <button className="btn btn-ghost btn-sm" onClick={()=>setView(VIEWS.DASHBOARD)}>← Back</button>
          <Avatar name={c.name} size={42}/>
          <div style={{flex:1,minWidth:120}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:20,lineHeight:1.2}}>{c.name}</div>
            <div style={{color:"var(--text2)",fontSize:12,marginTop:2}}>
              {c.party||"Independent"}{c.ward?` · ${c.ward}`:""}
              {c.phone && <span style={{marginLeft:10}}>📞 {c.phone}</span>}
            </div>
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
            <span className="tag" style={{background:tier.bg,color:tier.color}}>● {tier.label}</span>
            <span className="tag" style={{background:`${st.color}20`,color:st.color}}>{st.label}</span>
            {c.electionDate && <CountdownBadge dateStr={c.electionDate}/>}
          </div>
          <div style={{display:"flex",gap:8}}>
            <button className="btn btn-ghost btn-sm" onClick={()=>openForm(c)}>✏️ Edit</button>
            <button className="btn btn-ghost btn-sm" onClick={()=>printReport([c])}>🖨️</button>
            <button className="btn btn-red btn-sm" onClick={()=>setModal({type:"delete",id:c.id})}>Delete</button>
          </div>
        </div>

        {/* Tags */}
        {c.tags && (
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
            {c.tags.split(",").filter(Boolean).map(t=>(
              <span key={t} className="chip">{t.trim()}</span>
            ))}
          </div>
        )}

        {/* Status selector */}
        <div className="card" style={{marginBottom:16,padding:"14px 22px"}}>
          <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
            <span style={{color:"var(--text2)",fontSize:12,fontFamily:"'Syne',sans-serif",letterSpacing:.5}}>STATUS</span>
            {STATUS_OPTIONS.map(s=>(
              <button key={s.value} className="btn btn-sm" onClick={()=>updateStatus(c.id,s.value)}
                style={{
                  background:(c.status||"active")===s.value?`${s.color}25`:"transparent",
                  border:`1px solid ${(c.status||"active")===s.value?s.color:"var(--border2)"}`,
                  color:(c.status||"active")===s.value?s.color:"var(--text2)"
                }}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}} className="grid-2">
          {/* Score Breakdown */}
          <div className="card">
            <div style={{display:"flex",alignItems:"center",gap:18,marginBottom:20}}>
              <ScoreRing score={c.score} size={96}/>
              <div>
                <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:26,color:tier.color,lineHeight:1}}>
                  {c.score}<span style={{fontSize:13,color:"var(--text2)"}}>/100</span>
                </div>
                <div style={{color:"var(--text2)",fontSize:12,marginTop:2}}>Overall Score</div>
                {c.voters && <div style={{color:"var(--text3)",fontSize:12,marginTop:6}}>👥 {parseInt(c.voters).toLocaleString()} voters</div>}
                {c.address && <div style={{color:"var(--text3)",fontSize:11,marginTop:3}}>📍 {c.address}</div>}
              </div>
            </div>
            {[
              {label:"Issue Competency",val:bd.issues, max:25,color:"#f5c542"},
              {label:"Voter Base",      val:bd.voters,  max:15,color:"#4fc3f7"},
              {label:"Field Work",      val:bd.field,   max:20,color:"#a78bfa"},
              {label:"Network",         val:bd.network, max:20,color:"#fb7185"},
              {label:"Experience",      val:bd.experience,max:10,color:"#00e5a0"},
              {label:"Popularity",      val:bd.popularity,max:10,color:"#ffa07a"},
            ].map((s,i)=>(
              <div key={i} style={{marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{color:"var(--text2)",fontSize:12}}>{s.label}</span>
                  <span style={{color:s.color,fontWeight:700,fontSize:12,fontFamily:"'Syne',sans-serif"}}>{s.val}/{s.max}</span>
                </div>
                <div style={{height:4,background:"var(--border2)",borderRadius:2}}>
                  <div style={{height:"100%",width:`${(s.val/s.max)*100}%`,background:s.color,borderRadius:2,transition:"width 1s ease"}}/>
                </div>
              </div>
            ))}
          </div>

          {/* Radar */}
          <div className="card">
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)",marginBottom:14}}>Competency Radar</div>
            <ResponsiveContainer width="100%" height={230}>
              <RadarChart data={radarData(c)}>
                <PolarGrid stroke="var(--border2)"/>
                <PolarAngleAxis dataKey="subject" tick={{fill:"var(--text2)",fontSize:11,fontFamily:"Syne,sans-serif"}}/>
                <Radar name={c.name} dataKey="value" stroke={tier.color} fill={tier.color} fillOpacity={0.14} strokeWidth={2}/>
              </RadarChart>
            </ResponsiveContainer>
            {/* Quick stats */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginTop:10}}>
              {[
                {l:"Water",v:c.water,icon:"💧",c:"#4fc3f7"},
                {l:"Road",v:c.road,icon:"🛣",c:"#f5c542"},
                {l:"Sanitation",v:c.sanitation,icon:"♻️",c:"#00e5a0"},
              ].map(s=>(
                <div key={s.l} style={{background:"var(--bg2)",borderRadius:8,padding:"8px 10px",textAlign:"center"}}>
                  <div style={{fontSize:16}}>{s.icon}</div>
                  <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:16,color:s.c}}>{s.v}/5</div>
                  <div style={{color:"var(--text2)",fontSize:10}}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="card" style={{marginBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)"}}>📝 Notes</div>
            {!isEditingNote
              ? <button className="btn btn-ghost btn-sm" onClick={()=>setEditingNote({[c.id]:c.notes||""})}>Edit</button>
              : <div style={{display:"flex",gap:8}}>
                  <button className="btn btn-ghost btn-sm" onClick={()=>setEditingNote({})}>Cancel</button>
                  <button className="btn btn-green btn-sm" onClick={()=>saveNote(c.id,editingNote[c.id])}>Save</button>
                </div>
            }
          </div>
          {isEditingNote
            ? <textarea value={editingNote[c.id]} onChange={e=>setEditingNote({[c.id]:e.target.value})} placeholder="Add notes…"/>
            : <div style={{color:c.notes?"var(--text)":"var(--text3)",fontSize:14,lineHeight:1.7,minHeight:50}}>
                {c.notes||"No notes yet. Click Edit to add observations."}
              </div>
          }
        </div>

        {/* AI Analysis */}
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)"}}>🤖 AI Strategic Analysis</div>
            <button className="btn btn-blue btn-sm" onClick={()=>runAI(c)} disabled={loading}>
              {loading?"⏳ Analyzing…":ai?"🔄 Re-analyze":"✨ Generate Analysis"}
            </button>
          </div>
          {loading && (
            <div style={{textAlign:"center",padding:"28px",color:"#4fc3f7"}}>
              <div style={{fontSize:28,animation:"spin 1s linear infinite",display:"inline-block"}}>⚙️</div>
              <div style={{marginTop:10,fontFamily:"'Syne',sans-serif",fontSize:12,letterSpacing:1}}>Claude is analyzing {c.name}…</div>
            </div>
          )}
          {!loading && !ai && (
            <div style={{textAlign:"center",padding:"28px",color:"var(--text3)",fontSize:14}}>
              Click "Generate Analysis" to get AI-powered strategic recommendations
            </div>
          )}
          {!loading && ai && (
            <div className="animate">
              <div style={{display:"flex",gap:12,marginBottom:18,flexWrap:"wrap"}}>
                <div style={{background:"var(--bg2)",borderRadius:10,padding:"12px 18px",textAlign:"center",minWidth:110}}>
                  <div style={{color:"var(--text2)",fontSize:9,fontFamily:"'Syne',sans-serif",letterSpacing:1.5,textTransform:"uppercase",marginBottom:4}}>Win Chance</div>
                  <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:18,
                    color:ai.winChance==="Very High"?"#00e5a0":ai.winChance==="High"?"#4fc3f7":ai.winChance==="Medium"?"#f5c542":"#ff6b6b"}}>
                    {ai.winChance}
                  </div>
                </div>
                <div style={{background:"var(--bg2)",borderRadius:10,padding:"12px 18px",flex:1}}>
                  <div style={{color:"var(--text2)",fontSize:9,fontFamily:"'Syne',sans-serif",letterSpacing:1.5,textTransform:"uppercase",marginBottom:6}}>Verdict</div>
                  <div style={{fontSize:13,lineHeight:1.6}}>{ai.verdict}</div>
                </div>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}} className="grid-2">
                <div style={{background:"#00e5a010",border:"1px solid #00e5a020",borderRadius:10,padding:14}}>
                  <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:1,color:"#00e5a0",marginBottom:8}}>✅ STRENGTHS</div>
                  {ai.strengths?.map((s,i)=><div key={i} style={{fontSize:12,color:"var(--text)",marginBottom:5,lineHeight:1.5}}>· {s}</div>)}
                </div>
                <div style={{background:"#ff6b6b10",border:"1px solid #ff6b6b20",borderRadius:10,padding:14}}>
                  <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:1,color:"#ff6b6b",marginBottom:8}}>⚠️ WEAKNESSES</div>
                  {ai.weaknesses?.map((w,i)=><div key={i} style={{fontSize:12,color:"var(--text)",marginBottom:5,lineHeight:1.5}}>· {w}</div>)}
                </div>
              </div>

              {ai.riskFactors?.length>0 && (
                <div style={{background:"#f5c54210",border:"1px solid #f5c54225",borderRadius:10,padding:14,marginBottom:12}}>
                  <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:1,color:"#f5c542",marginBottom:8}}>🔥 RISK FACTORS</div>
                  {ai.riskFactors.map((r,i)=><div key={i} style={{fontSize:12,color:"var(--text)",marginBottom:4}}>· {r}</div>)}
                </div>
              )}

              <div style={{background:"#4fc3f710",border:"1px solid #4fc3f720",borderRadius:10,padding:14,marginBottom:12}}>
                <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:1,color:"#4fc3f7",marginBottom:8}}>📋 CAMPAIGN STRATEGY</div>
                <div style={{fontSize:13,lineHeight:1.7}}>{ai.strategy}</div>
              </div>

              {ai.nextSteps?.length>0 && (
                <div style={{background:"var(--bg2)",borderRadius:10,padding:14,marginBottom:12}}>
                  <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:1,color:"var(--text2)",marginBottom:8}}>🚀 NEXT STEPS</div>
                  {ai.nextSteps.map((s,i)=>(
                    <div key={i} style={{display:"flex",gap:10,marginBottom:6,alignItems:"flex-start"}}>
                      <span style={{background:"#00e5a025",color:"#00e5a0",borderRadius:"50%",width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,flexShrink:0}}>{i+1}</span>
                      <span style={{fontSize:12,lineHeight:1.5}}>{s}</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{background:"#a78bfa15",border:"1px solid #a78bfa25",borderRadius:10,padding:12}}>
                <span style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,color:"#a78bfa",letterSpacing:1}}>💡 KEY ADVICE: </span>
                <span style={{fontSize:13}}>{ai.keyAdvice}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ── COMPARE VIEW ──────────────────────────────────────────────────────────────
  const CompareView = () => {
    const [a,b] = compareIds.map(id=>candidates.find(c=>c.id===id)).filter(Boolean);
    if (!a||!b) return (
      <div className="animate" style={{textAlign:"center",padding:"80px 20px"}}>
        <div style={{fontSize:44,marginBottom:14}}>⚖️</div>
        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:20,marginBottom:8}}>Select 2 Candidates</div>
        <div style={{color:"var(--text2)",fontSize:13}}>Tick the compare checkbox on 2 candidates in the Dashboard</div>
        <button className="btn btn-ghost" style={{marginTop:18}} onClick={()=>setView(VIEWS.DASHBOARD)}>← Dashboard</button>
      </div>
    );
    const fields = [
      {label:"Overall Score",ka:"score",max:100,color:"#00e5a0"},
      {label:"Water",        ka:"water",max:5,color:"#4fc3f7"},
      {label:"Road",         ka:"road", max:5,color:"#f5c542"},
      {label:"Sanitation",   ka:"sanitation",max:5,color:"#00e5a0"},
      {label:"Experience",   ka:"experience",max:5,color:"#a78bfa"},
      {label:"Popularity",   ka:"popularity",max:5,color:"#fb7185"},
      {label:"Verifier",     ka:"verifier",  max:5,color:"#ffa07a"},
      {label:"Network",      ka:"network",   max:20,color:"#4fc3f7"},
    ];
    const wins = {a:0,b:0};
    fields.forEach(f=>{
      const va=a[f.ka]||0,vb=b[f.ka]||0;
      if(va>vb) wins.a++; else if(vb>va) wins.b++;
    });
    return (
      <div className="animate">
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:24}}>
          <button className="btn btn-ghost btn-sm" onClick={()=>setView(VIEWS.DASHBOARD)}>← Back</button>
          <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:18}}>Head-to-Head</div>
        </div>
        {/* Winner banner */}
        {wins.a!==wins.b && (
          <div style={{textAlign:"center",padding:"10px",marginBottom:16,background:`${wins.a>wins.b?avatarColor(a.name):avatarColor(b.name)}15`,
            border:`1px solid ${wins.a>wins.b?avatarColor(a.name):avatarColor(b.name)}30`,borderRadius:10}}>
            <span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:13,letterSpacing:1}}>
              🏆 {wins.a>wins.b?a.name:b.name} wins {Math.max(wins.a,wins.b)}-{Math.min(wins.a,wins.b)} categories
            </span>
          </div>
        )}
        <div style={{display:"grid",gridTemplateColumns:"1fr auto 1fr",gap:16,marginBottom:18,alignItems:"center"}}>
          {[a,null,b].map((c,i)=>c?(
            <div key={i} className="card" style={{textAlign:"center"}}>
              <Avatar name={c.name} size={48}/>
              <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:16,marginTop:10}}>{c.name}</div>
              <div style={{color:"var(--text2)",fontSize:12}}>{c.party||"Independent"}</div>
              <div style={{marginTop:8}}><ScoreRing score={c.score} size={72}/></div>
              <span className="tag" style={{background:getTier(c.score).bg,color:getTier(c.score).color,marginTop:8,display:"inline-block"}}>{getTier(c.score).label}</span>
              <div style={{marginTop:8,fontFamily:"'Syne',sans-serif",fontSize:11,color:"var(--text2)"}}>
                Won {i===0?wins.a:wins.b} / {fields.length} categories
              </div>
            </div>
          ):(
            <div key={i} style={{textAlign:"center",color:"var(--text3)",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:13,letterSpacing:2}}>VS</div>
          ))}
        </div>
        {fields.map((f,i)=>{
          const va=a[f.ka]||0,vb=b[f.ka]||0;
          const winner=va>vb?"a":vb>va?"b":"tie";
          return (
            <div key={i} className="card" style={{marginBottom:8,padding:"14px 20px"}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr auto 1fr",gap:16,alignItems:"center"}}>
                <div>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                    <span style={{fontFamily:"'Syne',sans-serif",fontWeight:winner==="a"?"800":"400",color:winner==="a"?f.color:"var(--text)",fontSize:14}}>{va}</span>
                    {winner==="a"&&<span style={{color:f.color,fontSize:10}}>▲</span>}
                  </div>
                  <div style={{height:4,background:"var(--border2)",borderRadius:2}}>
                    <div style={{height:"100%",width:`${(va/f.max)*100}%`,background:winner==="a"?f.color:"var(--border2)",borderRadius:2,transition:"width .8s ease"}}/>
                  </div>
                </div>
                <div style={{textAlign:"center",color:"var(--text3)",fontSize:10,fontFamily:"'Syne',sans-serif",letterSpacing:.5,whiteSpace:"nowrap",minWidth:80}}>{f.label}</div>
                <div>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                    {winner==="b"&&<span style={{color:f.color,fontSize:10}}>▲</span>}
                    <span style={{fontFamily:"'Syne',sans-serif",fontWeight:winner==="b"?"800":"400",color:winner==="b"?f.color:"var(--text)",fontSize:14,marginLeft:"auto"}}>{vb}</span>
                  </div>
                  <div style={{height:4,background:"var(--border2)",borderRadius:2}}>
                    <div style={{height:"100%",width:`${(vb/f.max)*100}%`,background:winner==="b"?f.color:"var(--border2)",borderRadius:2,float:"right",transition:"width .8s ease"}}/>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <div className="card" style={{marginTop:18}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)",marginBottom:14}}>Radar Overlay</div>
          <ResponsiveContainer width="100%" height={270}>
            <RadarChart data={radarData(a).map((d,i)=>({...d,valueB:radarData(b)[i].value}))}>
              <PolarGrid stroke="var(--border2)"/>
              <PolarAngleAxis dataKey="subject" tick={{fill:"var(--text2)",fontSize:11,fontFamily:"Syne,sans-serif"}}/>
              <Radar name={a.name} dataKey="value" stroke="#00e5a0" fill="#00e5a0" fillOpacity={0.12} strokeWidth={2}/>
              <Radar name={b.name} dataKey="valueB" stroke="#f5c542" fill="#f5c542" fillOpacity={0.12} strokeWidth={2}/>
              <Tooltip contentStyle={{background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:8,fontFamily:"Syne,sans-serif",fontSize:11}}/>
              <Legend wrapperStyle={{fontFamily:"Syne,sans-serif",fontSize:11}}/>
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  // ── ANALYTICS VIEW ────────────────────────────────────────────────────────────
  const AnalyticsView = () => {
    if (candidates.length===0) return (
      <div className="animate" style={{textAlign:"center",padding:"80px 20px"}}>
        <div style={{fontSize:44,marginBottom:14}}>📊</div>
        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:20,marginBottom:8}}>No Data Yet</div>
        <div style={{color:"var(--text2)",fontSize:13}}>Add candidates to see analytics</div>
      </div>
    );
    const tiers   = ["Elite","Strong","Competitive","Weak"];
    const statuses = STATUS_OPTIONS;
    const avgScore = Math.round(candidates.reduce((s,c)=>s+c.score,0)/candidates.length);
    const barData  = [...candidates].sort((a,b)=>b.score-a.score).slice(0,10).map(c=>({
      name:c.name.split(" ")[0],score:c.score,fill:getTier(c.score).color
    }));
    // Score distribution histogram
    const buckets = [
      {range:"0-20", count:candidates.filter(c=>c.score<20).length,color:"#ff6b6b"},
      {range:"20-40",count:candidates.filter(c=>c.score>=20&&c.score<40).length,color:"#ff6b6b"},
      {range:"40-60",count:candidates.filter(c=>c.score>=40&&c.score<60).length,color:"#f5c542"},
      {range:"60-80",count:candidates.filter(c=>c.score>=60&&c.score<80).length,color:"#4fc3f7"},
      {range:"80+",  count:candidates.filter(c=>c.score>=80).length,color:"#00e5a0"},
    ];
    // Party breakdown
    const partyMap = {};
    candidates.forEach(c=>{const p=c.party||"Independent";partyMap[p]=(partyMap[p]||0)+1;});
    const partyData = Object.entries(partyMap).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,count],i)=>({name,count,fill:PARTY_COLORS[i%PARTY_COLORS.length]}));

    return (
      <div className="animate">
        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:20,marginBottom:22}}>📊 Analytics</div>
        {/* Stats */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:22}} className="grid-4">
          <StatCard icon="👥" label="Total" value={candidates.length} color="#00e5a0"/>
          <StatCard icon="⭐" label="Avg Score" value={avgScore} color="#f5c542"/>
          <StatCard icon="🏆" label="Elite" value={candidates.filter(c=>c.score>=80).length} color="#00e5a0"/>
          <StatCard icon="📍" label="Wards" value={new Set(candidates.map(c=>c.ward).filter(Boolean)).size} color="#4fc3f7"/>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}} className="grid-2">
          {/* Score bar */}
          <div className="card">
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)",marginBottom:14}}>Top 10 by Score</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={barData} margin={{top:0,right:0,left:-24,bottom:0}}>
                <XAxis dataKey="name" tick={{fill:"var(--text2)",fontSize:10,fontFamily:"Syne,sans-serif"}} axisLine={false} tickLine={false}/>
                <YAxis domain={[0,100]} tick={{fill:"var(--text2)",fontSize:9}} axisLine={false} tickLine={false}/>
                <Tooltip contentStyle={{background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:8,fontFamily:"Syne,sans-serif",fontSize:11}} cursor={{fill:"var(--border)"}}/>
                <Bar dataKey="score" radius={[4,4,0,0]}>
                  {barData.map((e,i)=><Cell key={i} fill={e.fill} fillOpacity={0.85}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Histogram */}
          <div className="card">
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)",marginBottom:14}}>Score Distribution</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={buckets} margin={{top:0,right:0,left:-24,bottom:0}}>
                <XAxis dataKey="range" tick={{fill:"var(--text2)",fontSize:10,fontFamily:"Syne,sans-serif"}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:"var(--text2)",fontSize:9}} axisLine={false} tickLine={false}/>
                <Tooltip contentStyle={{background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:8,fontFamily:"Syne,sans-serif",fontSize:11}} cursor={{fill:"var(--border)"}}/>
                <Bar dataKey="count" radius={[4,4,0,0]}>
                  {buckets.map((e,i)=><Cell key={i} fill={e.color} fillOpacity={0.85}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}} className="grid-2">
          {/* Tier */}
          <div className="card">
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)",marginBottom:14}}>Tier Breakdown</div>
            {tiers.map(t=>{
              const cnt = candidates.filter(c=>c.tier===t).length;
              const tier = getTier(t==="Elite"?85:t==="Strong"?70:t==="Competitive"?55:30);
              return (
                <div key={t} style={{marginBottom:14}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                    <span style={{fontFamily:"'Syne',sans-serif",fontSize:12,color:tier.color,fontWeight:700}}>{t}</span>
                    <span style={{color:"var(--text2)",fontSize:12}}>{cnt} · {candidates.length?Math.round(cnt/candidates.length*100):0}%</span>
                  </div>
                  <div style={{height:6,background:"var(--border2)",borderRadius:3}}>
                    <div style={{height:"100%",width:candidates.length?`${(cnt/candidates.length)*100}%`:"0%",
                      background:`linear-gradient(90deg,${tier.color}80,${tier.color})`,borderRadius:3,transition:"width 1s ease"}}/>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Status */}
          <div className="card">
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)",marginBottom:14}}>Status Breakdown</div>
            {STATUS_OPTIONS.map(s=>{
              const cnt = candidates.filter(c=>(c.status||"active")===s.value).length;
              return (
                <div key={s.value} style={{marginBottom:14}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                    <span style={{fontFamily:"'Syne',sans-serif",fontSize:12,color:s.color,fontWeight:700}}>{s.label}</span>
                    <span style={{color:"var(--text2)",fontSize:12}}>{cnt} · {candidates.length?Math.round(cnt/candidates.length*100):0}%</span>
                  </div>
                  <div style={{height:6,background:"var(--border2)",borderRadius:3}}>
                    <div style={{height:"100%",width:candidates.length?`${(cnt/candidates.length)*100}%`:"0%",
                      background:`linear-gradient(90deg,${s.color}80,${s.color})`,borderRadius:3,transition:"width 1s ease"}}/>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Party breakdown */}
        {partyData.length>0 && (
          <div className="card">
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,letterSpacing:1.5,textTransform:"uppercase",color:"var(--text2)",marginBottom:14}}>Party Distribution</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={partyData} layout="vertical" margin={{top:0,right:30,left:0,bottom:0}}>
                <XAxis type="number" tick={{fill:"var(--text2)",fontSize:9}} axisLine={false} tickLine={false}/>
                <YAxis dataKey="name" type="category" tick={{fill:"var(--text2)",fontSize:10,fontFamily:"Syne,sans-serif"}} axisLine={false} tickLine={false} width={80}/>
                <Tooltip contentStyle={{background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:8,fontFamily:"Syne,sans-serif",fontSize:11}} cursor={{fill:"var(--border)"}}/>
                <Bar dataKey="count" radius={[0,4,4,0]}>
                  {partyData.map((e,i)=><Cell key={i} fill={e.fill} fillOpacity={0.85}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    );
  };

  // ── FORM VIEW ─────────────────────────────────────────────────────────────────
  const FormView = () => (
    <div className="animate">
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:22}}>
        <button className="btn btn-ghost btn-sm" onClick={()=>{setView(editingId?VIEWS.PROFILE:VIEWS.DASHBOARD);setEditingId(null);}}>← Back</button>
        <div>
          <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:20}}>{editingId?"Edit Candidate":"New Candidate"}</div>
          <div style={{color:"var(--text2)",fontSize:13}}>Fill details to evaluate viability</div>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"3fr 2fr",gap:22}} className="grid-2">
        <div>
          {/* Basic Info */}
          <div className="card" style={{marginBottom:14}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:2,textTransform:"uppercase",color:"#00e5a0",marginBottom:14}}>{t.basicInfo}</div>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <input placeholder={t.fullName} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <input placeholder={t.party} value={form.party} onChange={e=>setForm({...form,party:e.target.value})}/>
                <input placeholder={t.ward} value={form.ward} onChange={e=>setForm({...form,ward:e.target.value})}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <input type="number" placeholder={t.voters} value={form.voters} onChange={e=>setForm({...form,voters:e.target.value})}/>
                <input type="date" placeholder={t.date} value={form.electionDate||""} onChange={e=>setForm({...form,electionDate:e.target.value})}
                  style={{colorScheme:theme==="dark"?"dark":"light"}}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <input placeholder={t.phone} value={form.phone||""} onChange={e=>setForm({...form,phone:e.target.value})}/>
                <input placeholder={t.email} value={form.email||""} onChange={e=>setForm({...form,email:e.target.value})}/>
              </div>
              <input placeholder={t.address} value={form.address||""} onChange={e=>setForm({...form,address:e.target.value})}/>
            </div>
          </div>

          {/* Status */}
          <div className="card" style={{marginBottom:14}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:2,textTransform:"uppercase",color:"#4fc3f7",marginBottom:12}}>Status & Tags</div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>
              {STATUS_OPTIONS.map(s=>(
                <button key={s.value} className="btn btn-sm" type="button" onClick={()=>setForm({...form,status:s.value})}
                  style={{background:form.status===s.value?`${s.color}25`:"transparent",
                    border:`1px solid ${form.status===s.value?s.color:"var(--border2)"}`,
                    color:form.status===s.value?s.color:"var(--text2)"}}>
                  {s.label}
                </button>
              ))}
            </div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:10,letterSpacing:1,color:"var(--text2)",marginBottom:8}}>TAGS</div>
            <TagChips value={form.tags||""} onChange={v=>setForm({...form,tags:v})}/>
          </div>

          {/* Issues */}
          <div className="card" style={{marginBottom:14}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:2,textTransform:"uppercase",color:"#f5c542",marginBottom:14}}>Issue Competency</div>
            <Slider label="Water Access"        icon="💧" value={form.water}     color="#4fc3f7" onChange={v=>setForm({...form,water:v})}/>
            <Slider label="Road Infrastructure" icon="🛣️" value={form.road}      color="#f5c542" onChange={v=>setForm({...form,road:v})}/>
            <Slider label="Sanitation"           icon="♻️" value={form.sanitation}color="#00e5a0" onChange={v=>setForm({...form,sanitation:v})}/>
          </div>

          {/* Field */}
          <div className="card" style={{marginBottom:14}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:2,textTransform:"uppercase",color:"#a78bfa",marginBottom:14}}>Field & Background</div>
            <Slider label="Verifier Rating"  icon="✅" value={form.verifier}   color="#a78bfa" onChange={v=>setForm({...form,verifier:v})}/>
            <Slider label="Network Score"    icon="🌐" value={form.network}    min={1} max={20} color="#fb7185" onChange={v=>setForm({...form,network:v})}/>
            <Slider label="Experience Level" icon="🎓" value={form.experience} color="#ffa07a" onChange={v=>setForm({...form,experience:v})}/>
            <Slider label="Popularity"       icon="⭐" value={form.popularity} color="#f5c542" onChange={v=>setForm({...form,popularity:v})}/>
          </div>

          {/* Notes */}
          <div className="card">
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:2,textTransform:"uppercase",color:"var(--text2)",marginBottom:12}}>Notes</div>
            <textarea placeholder="Observations, intelligence, campaign notes…" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>
          </div>
        </div>

        {/* Live Preview */}
        <div style={{position:"sticky",top:72,alignSelf:"start",maxHeight:"calc(100vh - 100px)",overflowY:"auto",paddingBottom:10}}>
          <div className="card" style={{border:`1px solid ${liveTier.color}25`,textAlign:"center"}}>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:10,letterSpacing:2,textTransform:"uppercase",color:"var(--text2)",marginBottom:14}}>Live Preview</div>
            <div style={{display:"flex",justifyContent:"center",marginBottom:10}}>
              {form.name ? <Avatar name={form.name} size={52}/> : <div style={{width:52,height:52,borderRadius:"50%",background:"var(--border2)"}}/>}
            </div>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:15,marginBottom:2}}>{form.name||"—"}</div>
            <div style={{color:"var(--text2)",fontSize:12,marginBottom:12}}>{form.party||"No party"} {form.ward?`· ${form.ward}`:""}</div>
            <div style={{display:"flex",justifyContent:"center",marginBottom:10}}><ScoreRing score={liveScore} size={100}/></div>
            <span className="tag" style={{background:liveTier.bg,color:liveTier.color,marginBottom:18,display:"inline-block"}}>● {liveTier.label}</span>
            {[
              {l:"Issues",   v:liveBreak.issues,   m:25, c:"#f5c542"},
              {l:"Voters",   v:liveBreak.voters,   m:15, c:"#4fc3f7"},
              {l:"Field",    v:liveBreak.field,    m:20, c:"#a78bfa"},
              {l:"Network",  v:liveBreak.network,  m:20, c:"#fb7185"},
              {l:"Experience",v:liveBreak.experience,m:10,c:"#00e5a0"},
              {l:"Popularity",v:liveBreak.popularity,m:10,c:"#ffa07a"},
            ].map((s,i)=>(
              <div key={i} style={{marginBottom:9,textAlign:"left"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                  <span style={{color:"var(--text2)",fontSize:11}}>{s.l}</span>
                  <span style={{color:s.c,fontWeight:700,fontSize:11,fontFamily:"'Syne',sans-serif"}}>{s.v}/{s.m}</span>
                </div>
                <div style={{height:3,background:"var(--border2)",borderRadius:2}}>
                  <div style={{height:"100%",width:`${(s.v/s.m)*100}%`,background:s.c,borderRadius:2,transition:"width .25s"}}/>
                </div>
              </div>
            ))}
            {form.electionDate && (
              <div style={{marginTop:12}}><CountdownBadge dateStr={form.electionDate}/></div>
            )}
            <button className="btn btn-green" style={{width:"100%",marginTop:16,justifyContent:"center",opacity:submitting?.6:1}}
              onClick={handleSubmit} disabled={submitting}>
              {submitting?"⏳ Saving…":editingId?"✓ Update Candidate":"✓ Save Candidate"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // ── DASHBOARD ─────────────────────────────────────────────────────────────────
  const DashboardView = () => (
    <div className="animate">
      {/* Election countdown banner */}
      {electionDays !== null && electionDays >= 0 && (
        <div style={{background:electionDays<7?"#ff6b6b12":electionDays<30?"#f5c54212":"#00e5a012",
          border:`1px solid ${electionDays<7?"#ff6b6b30":electionDays<30?"#f5c54230":"#00e5a030"}`,
          borderRadius:12,padding:"12px 20px",marginBottom:18,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:13}}>
            🗓 Election Day {electionDays===0?"is TODAY!":electionDays===1?"is TOMORROW!":`: ${electionDays} days away`}
          </div>
          <div style={{color:"var(--text2)",fontSize:12}}>{new Date(globalElectionDate).toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</div>
        </div>
      )}

      {/* Stats */}
      {candidates.length>0 && (
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:22}} className="grid-4">
          <StatCard icon="👥" label="Total" value={candidates.length} color="#00e5a0"/>
          <StatCard icon="🏆" label="Top Score" value={candidates[0]?.score||0} color="#f5c542"/>
          <StatCard icon="⚡" label="Elite" value={candidates.filter(c=>c.score>=80).length} color="#00e5a0"/>
          <StatCard icon="✅" label="Active" value={candidates.filter(c=>(c.status||"active")==="active").length} color="#4fc3f7"/>
        </div>
      )}

      {/* Toolbar */}
      {candidates.length>0 && (
        <div style={{display:"flex",gap:10,marginBottom:18,flexWrap:"wrap",alignItems:"center"}}>
          <input placeholder="🔍  Search name, party, ward, tag…" value={search} onChange={e=>setSearch(e.target.value)}
            style={{flex:1,minWidth:180,background:"var(--bg2)"}}/>
          <select value={filterTier} onChange={e=>setFilterTier(e.target.value)} style={{width:"auto",minWidth:120}}>
            <option value="all">All Tiers</option>
            {["Elite","Strong","Competitive","Weak"].map(t=><option key={t} value={t}>{t}</option>)}
          </select>
          <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} style={{width:"auto",minWidth:120}}>
            <option value="all">All Status</option>
            {STATUS_OPTIONS.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{width:"auto",minWidth:120}}>
            {SORT_OPTIONS.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      )}

      {/* Action bar */}
      <div style={{display:"flex",gap:8,marginBottom:18,flexWrap:"wrap",alignItems:"center"}}>
        {selectedIds.length>0 && (
          <>
            <span style={{color:"var(--text2)",fontSize:12,fontFamily:"'Syne',sans-serif"}}>{selectedIds.length} selected</span>
            <button className="btn btn-red btn-sm" onClick={()=>setModal({type:"bulkDelete"})}>🗑 Delete Selected</button>
            <button className="btn btn-ghost btn-sm" onClick={()=>exportCSV(candidates.filter(c=>selectedIds.includes(c.id)))}>⬇ CSV</button>
            <button className="btn btn-ghost btn-sm" onClick={()=>setSelectedIds([])}>Clear</button>
          </>
        )}
        {compareIds.length===2 && (
          <button className="btn btn-blue btn-sm" onClick={()=>setView(VIEWS.COMPARE)}>⚖️ Compare Now</button>
        )}
        <div style={{marginLeft:"auto",display:"flex",gap:8}}>
          <button className="btn btn-ghost btn-sm" onClick={()=>exportCSV(filtered)}>⬇ CSV</button>
          <button className="btn btn-ghost btn-sm" onClick={()=>exportJSON(candidates)}>⬇ JSON</button>
          <button className="btn btn-ghost btn-sm" onClick={()=>fileInputRef.current?.click()}>⬆ Import</button>
          <button className="btn btn-ghost btn-sm" onClick={()=>printReport(filtered)}>🖨️</button>
          {candidates.length>0 && <button className="btn btn-red btn-sm" onClick={()=>setModal({type:"clearAll"})}>Clear All</button>}
        </div>
      </div>

      <input ref={fileInputRef} type="file" accept=".json" style={{display:"none"}} onChange={handleImport}/>

      {/* Candidate List */}
      {filtered.length===0 && candidates.length===0 ? (
        <div style={{textAlign:"center",padding:"70px 20px",border:"1px dashed var(--border)",borderRadius:16}}>
          <div style={{fontSize:48,marginBottom:14}}>🗳️</div>
          <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:20,marginBottom:8}}>No Candidates Yet</div>
          <div style={{color:"var(--text2)",marginBottom:22,fontSize:13}}>Add your first candidate to begin analysis</div>
          <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>
            <button className="btn btn-green" onClick={()=>openForm(null)}>+ Add Candidate</button>
            <button className="btn btn-ghost" onClick={()=>fileInputRef.current?.click()}>⬆ Import JSON</button>
            <button className="btn btn-blue" onClick={loadSampleData}>✨ Load Sample Data</button>
          </div>
          <div style={{marginTop:16,color:"var(--text3)",fontSize:12}}>
            Press <span className="kbd">N</span> to add quickly · <span className="kbd">?</span> for shortcuts
          </div>
        </div>
      ) : filtered.length===0 ? (
        <div style={{textAlign:"center",padding:"50px",color:"var(--text2)",fontSize:13}}>No candidates match your filters.</div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {filtered.map((c,i)=>{
            const tier = getTier(c.score);
            const rank = candidates.indexOf(c);
            const medal = rank===0?"🥇":rank===1?"🥈":rank===2?"🥉":null;
            const isCompared = compareIds.includes(c.id);
            const isSelected = selectedIds.includes(c.id);
            const st = getStatusMeta(c.status||"active");
            return (
              <div key={c.id} className="card hover-card" style={{
                border:`1px solid ${isSelected?"#4fc3f770":isCompared?"#a78bfa60":rank===0?"#00e5a025":"var(--border)"}`,
                animation:`fadeUp .28s ease ${i*.035}s both`,cursor:"pointer",padding:"16px 20px",
                background:isSelected?"var(--border)":"var(--bg3)"
              }} onClick={()=>{setActiveId(c.id);setView(VIEWS.PROFILE);}}>
                <div style={{display:"flex",alignItems:"center",gap:14}}>
                  {/* Select checkbox */}
                  <div onClick={e=>e.stopPropagation()}>
                    <div style={{width:18,height:18,borderRadius:4,border:`2px solid ${isSelected?"#4fc3f7":"var(--border2)"}`,
                      background:isSelected?"#4fc3f720":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",
                      color:"#4fc3f7",fontSize:11,transition:"all .15s"}}
                      onClick={()=>toggleSelect(c.id)}>
                      {isSelected&&"✓"}
                    </div>
                  </div>
                  {/* Rank */}
                  <div style={{textAlign:"center",minWidth:32}}>
                    {medal?<div style={{fontSize:20}}>{medal}</div>
                      :<div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:15,color:"var(--text3)"}}>{rank+1}</div>}
                  </div>
                  <Avatar name={c.name} size={44}/>
                  <ScoreRing score={c.score} size={72}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4,flexWrap:"wrap"}}>
                      <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:16}}>{c.name}</div>
                      {c.party&&<span className="tag" style={{background:"var(--border)",color:"var(--text2)"}}>{c.party}</span>}
                      <span className="tag" style={{background:tier.bg,color:tier.color}}>● {tier.label}</span>
                      <span className="tag" style={{background:`${st.color}18`,color:st.color}}>{st.label}</span>
                      {c.electionDate && <CountdownBadge dateStr={c.electionDate}/>}
                    </div>
                    <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap"}}>
                      {c.ward&&<div style={{color:"var(--text2)",fontSize:12}}>📍 {c.ward}</div>}
                      {c.voters&&<div style={{color:"var(--text2)",fontSize:12}}>👥 {parseInt(c.voters).toLocaleString()}</div>}
                      {c.tags&&c.tags.split(",").filter(Boolean).slice(0,3).map(t=>(
                        <span key={t} className="chip" style={{fontSize:10}}>{t.trim()}</span>
                      ))}
                    </div>
                    <div style={{height:3,background:"var(--border2)",borderRadius:2,maxWidth:260,marginTop:8}}>
                      <div style={{height:"100%",width:`${c.score}%`,background:`linear-gradient(90deg,${tier.color}60,${tier.color})`,borderRadius:2}}/>
                    </div>
                  </div>
                  {/* Right actions */}
                  <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6}} onClick={e=>e.stopPropagation()}>
                    <div style={{display:"flex",gap:6}}>
                      <button className="btn btn-ghost btn-sm" onClick={()=>openForm(c)} style={{padding:"4px 8px"}}>✏️</button>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                      <div style={{width:26,height:26,borderRadius:6,cursor:"pointer",
                        border:`2px solid ${isCompared?"#a78bfa":"var(--border2)"}`,
                        background:isCompared?"#a78bfa20":"transparent",
                        display:"flex",alignItems:"center",justifyContent:"center",
                        color:isCompared?"#a78bfa":"var(--text3)",fontSize:12,transition:"all .15s"}}
                        onClick={()=>toggleCompare(c.id)}>
                        {isCompared?"✓":""}
                      </div>
                      <span style={{fontSize:8,color:"var(--text3)",fontFamily:"'Syne',sans-serif",letterSpacing:.5}}>CMP</span>
                    </div>
                  </div>
                  {c.notes&&<div title={c.notes} style={{fontSize:14,color:"#f5c54250",flexShrink:0}}>📝</div>}
                  <div style={{color:"var(--text3)",fontSize:16,flexShrink:0}}>›</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filtered.length>0 && (
        <div style={{color:"var(--text3)",fontSize:12,textAlign:"center",marginTop:14,fontFamily:"'Syne',sans-serif"}}>
          Showing {filtered.length} of {candidates.length} candidates
          {selectedIds.length>0 && ` · ${selectedIds.length} selected`}
        </div>
      )}
    </div>
  );

  // ── SHORTCUTS MODAL ───────────────────────────────────────────────────────────
  const ShortcutsModal = () => (
    <Modal title="⌨️ Keyboard Shortcuts" onClose={()=>setShowShortcuts(false)} width={360}>
      {[
        {key:"N",desc:"New candidate"},
        {key:"Esc",desc:"Go back / close"},
        {key:"?",desc:"Toggle shortcuts"},
      ].map(({key,desc})=>(
        <div key={key} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,paddingBottom:14,borderBottom:"1px solid var(--border)"}}>
          <span style={{fontSize:14}}>{desc}</span>
          <span className="kbd" style={{fontSize:13,padding:"4px 10px"}}>{key}</span>
        </div>
      ))}
      <div style={{color:"var(--text2)",fontSize:12,marginTop:4}}>More shortcuts coming soon</div>
    </Modal>
  );

  // ── RENDER ────────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{buildCSS(theme)}</style>
      <div style={{minHeight:"100vh",background:"var(--bg)"}}>
        {toast && <Toast {...toast}/>}
        {showShortcuts && <ShortcutsModal/>}

        {modal?.type==="delete" && (
          <Modal title="Remove Candidate?" onClose={()=>setModal(null)}>
            <div style={{color:"var(--text2)",fontSize:14,marginBottom:22}}>This action cannot be undone.</div>
            <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
              <button className="btn btn-ghost" onClick={()=>setModal(null)}>Cancel</button>
              <button className="btn" style={{background:"#ff6b6b",color:"#fff"}} onClick={()=>deleteCandidate(modal.id)}>Delete</button>
            </div>
          </Modal>
        )}
        {modal?.type==="bulkDelete" && (
          <Modal title={`Delete ${selectedIds.length} Candidates?`} onClose={()=>setModal(null)}>
            <div style={{color:"var(--text2)",fontSize:14,marginBottom:22}}>This cannot be undone.</div>
            <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
              <button className="btn btn-ghost" onClick={()=>setModal(null)}>Cancel</button>
              <button className="btn" style={{background:"#ff6b6b",color:"#fff"}} onClick={bulkDelete}>Delete All</button>
            </div>
          </Modal>
        )}
        {modal?.type==="clearAll" && (
          <Modal title="Clear All Data?" onClose={()=>setModal(null)}>
            <div style={{color:"var(--text2)",fontSize:14,marginBottom:22}}>All {candidates.length} candidates will be permanently removed.</div>
            <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
              <button className="btn btn-ghost" onClick={()=>setModal(null)}>Cancel</button>
              <button className="btn" style={{background:"#ff6b6b",color:"#fff"}} onClick={()=>{persist([]);setCompareIds([]);setSelectedIds([]);setModal(null);showToast("All data cleared");}}>Clear All</button>
            </div>
          </Modal>
        )}

        {/* HEADER */}
        <div style={{background:"var(--bg2)",borderBottom:"1px solid var(--border)",
          padding:"0 20px",height:58,display:"flex",alignItems:"center",
          justifyContent:"space-between",position:"sticky",top:0,zIndex:500,backdropFilter:"blur(12px)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:32,height:32,borderRadius:8,background:"linear-gradient(135deg,#00e5a0,#00b87a)",
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:15}}>🗳️</div>
            <div className="hide-mobile">
              <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:14,letterSpacing:2,textTransform:"uppercase",lineHeight:1.1}}>{t.title}</div>
              <div style={{color:"var(--text3)",fontSize:8,letterSpacing:2,textTransform:"uppercase"}}>{t.subtitle}</div>
            </div>
          </div>

          <div style={{display:"flex",gap:2}}>
            {[
              {id:VIEWS.DASHBOARD,icon:"📋",label:t.dashboard},
              {id:VIEWS.ANALYTICS,icon:"📊",label:t.analytics},
              {id:VIEWS.COMPARE,  icon:"⚖️", label:t.compare},
            ].map(n=>(
              <button key={n.id} className={`nav-item ${view===n.id?"active":""}`} onClick={()=>setView(n.id)}>
                {n.icon} <span className="nav-label">{n.label}</span>
              </button>
            ))}
          </div>

          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            {candidates.length>0 && (
              <span style={{background:"#00e5a015",border:"1px solid #00e5a030",
                padding:"3px 10px",borderRadius:20,fontFamily:"'Syne',sans-serif",
                fontWeight:700,fontSize:11,color:"#00e5a0"}} className="hide-mobile">
                {candidates.length}
              </span>
            )}
            <button className="btn btn-ghost btn-sm" onClick={()=>setLang(lang==="en"?"hi":"en")} title="Translate (Hindi/English)" style={{fontSize:15,padding:"4px 8px"}}>
              {lang==="en"?"A/अ":"अ/A"}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={toggleTheme} title="Toggle Dark/Light Mode" style={{fontSize:15,padding:"4px 8px"}}>
              {theme==="dark"?"☀️":"🌙"}
            </button>
            <button className="btn btn-green btn-sm" onClick={()=>openForm(null)}>{t.add}</button>
          </div>
        </div>

        {/* MAIN */}
        <div style={{maxWidth:960,margin:"0 auto",padding:"24px 16px"}}>
          {view===VIEWS.DASHBOARD && DashboardView()}
          {view===VIEWS.FORM      && FormView()}
          {view===VIEWS.PROFILE   && ProfileView()}
          {view===VIEWS.COMPARE   && CompareView()}
          {view===VIEWS.ANALYTICS && AnalyticsView()}
        </div>
      </div>
    </>
  );
}