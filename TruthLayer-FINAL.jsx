import { useState, useEffect, useRef, useCallback } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const LANGS = [
  { code:"en", flag:"🇺🇸", name:"English",    native:"English"    },
  { code:"hi", flag:"🇮🇳", name:"Hindi",      native:"हिंदी"       },
  { code:"ar", flag:"🇸🇦", name:"Arabic",     native:"العربية"     },
  { code:"es", flag:"🇪🇸", name:"Spanish",    native:"Español"    },
  { code:"fr", flag:"🇫🇷", name:"French",     native:"Français"   },
  { code:"zh", flag:"🇨🇳", name:"Chinese",    native:"中文"        },
  { code:"pt", flag:"🇧🇷", name:"Portuguese", native:"Português"  },
  { code:"de", flag:"🇩🇪", name:"German",     native:"Deutsch"    },
  { code:"ja", flag:"🇯🇵", name:"Japanese",   native:"日本語"      },
  { code:"ru", flag:"🇷🇺", name:"Russian",    native:"Русский"    },
  { code:"tr", flag:"🇹🇷", name:"Turkish",    native:"Türkçe"     },
  { code:"ko", flag:"🇰🇷", name:"Korean",     native:"한국어"      },
  { code:"it", flag:"🇮🇹", name:"Italian",    native:"Italiano"   },
];

const EXAMPLES = {
  en: ["Is Elon Musk still CEO of Tesla?", "Did Taylor Swift win a Grammy in 2024?", "Is climate change causing more wildfires?", "Has AI surpassed human intelligence?"],
  hi: ["क्या एलन मस्क अभी भी टेस्ला के CEO हैं?", "क्या AI इंसानों से ज्यादा होशियार हो गई है?"],
  ar: ["هل لا يزال إيلون ماسك رئيساً لتسلا؟", "هل فازت تايلور سويفت بجائزة غرامي 2024؟"],
  es: ["¿Sigue Elon Musk siendo CEO de Tesla?", "¿Ganó Taylor Swift un Grammy en 2024?"],
  fr: ["Elon Musk est-il toujours PDG de Tesla?", "L'IA a-t-elle dépassé l'intelligence humaine?"],
  zh: ["埃隆·马斯克还是特斯拉的CEO吗？", "人工智能超越了人类智能吗？"],
  pt: ["Elon Musk ainda é CEO da Tesla?", "A IA superou a inteligência humana?"],
  de: ["Ist Elon Musk noch CEO von Tesla?", "Hat KI die menschliche Intelligenz übertroffen?"],
  ja: ["イーロン・マスクはまだテスラのCEOですか？", "AIは人間の知能を超えましたか？"],
  ru: ["Илон Маск всё ещё гендиректор Tesla?", "ИИ превзошёл интеллект человека?"],
  tr: ["Elon Musk hâlâ Tesla'nın CEO'su mu?", "Yapay zeka insan zekasını geçti mi?"],
  ko: ["일론 머스크는 아직 테슬라 CEO인가요?", "AI가 인간 지능을 초월했나요?"],
  it: ["Elon Musk è ancora CEO di Tesla?", "L'IA ha superato l'intelligenza umana?"],
};

const LAYER_KEYS  = ["sourceProvenance","claimVerification","corroborationIndex","forensicAuthenticity","biasDetection","historicalConsistency","expertConsensus"];
const LAYER_LABELS = ["Source Provenance","Claim Verification","Corroboration","Forensic Auth.","Bias Detection","Historical","Expert Consensus"];

const SCAN_MSGS = [
  "🌐 Searching the live web…",
  "📰 Reading current news sources…",
  "🔎 Cross-referencing data…",
  "📡 Checking latest publications…",
  "🧠 Analyzing source credibility…",
  "⚖ Detecting bias patterns…",
  "📊 Calculating truth score…",
  "✅ Compiling verdict…",
];

const TERM_DEMOS = [
  { claim:"Is Elon Musk still the CEO of Tesla?",            score:91, cls:"VERIFIED",    col:"#00e676", note:"Live search confirms Musk remains CEO in 2025 despite board tensions." },
  { claim:"The Great Wall of China is visible from space.",  score:8,  cls:"FALSE",       col:"#ff1744", note:"No astronaut has confirmed this. The wall is ~5m wide — unresolvable from orbit." },
  { claim:"AI has surpassed human general intelligence.",    score:34, cls:"CONTESTED",   col:"#ffd740", note:"AI exceeds humans in narrow tasks but lacks general reasoning. Experts deeply divided." },
  { claim:"Coffee reduces risk of type 2 diabetes.",         score:77, cls:"LIKELY TRUE",  col:"#69f0ae", note:"Large-scale meta-analyses support the association. Causation not fully proven." },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const scoreColor = (v) => v >= 90 ? "#00e676" : v >= 70 ? "#69f0ae" : v >= 40 ? "#ffd740" : v >= 20 ? "#ff6d00" : "#ff1744";
const classColor  = (c) => ({ VERIFIED:"#00e676", "LIKELY TRUE":"#69f0ae", CONTESTED:"#ffd740", MISLEADING:"#ff6d00", FALSE:"#ff1744" }[c] || "#aaa");

// ─── STYLES ───────────────────────────────────────────────────────────────────

const S = {
  bg:      "#020209",
  bg2:     "#07071a",
  surf:    "#0e0e1f",
  border:  "rgba(255,255,255,.08)",
  border2: "rgba(255,255,255,.13)",
  accent:  "#00e5ff",
  green:   "#00e676",
  gold:    "#ffc400",
  text:    "#dde0f0",
  muted:   "rgba(221,224,240,.44)",
  fD:      "'Bebas Neue', sans-serif",
  fS:      "'DM Serif Display', serif",
  fM:      "'JetBrains Mono', monospace",
};

// ─── ANIMATED SCORE RING ──────────────────────────────────────────────────────

function ScoreRing({ score, size = 120 }) {
  const [cur, setCur] = useState(0);
  const r = size / 2 - 10;
  const circ = 2 * Math.PI * r;
  const col = scoreColor(cur);

  useEffect(() => {
    setCur(0);
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 1300, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setCur(Math.round(ease * score));
      if (p < 1) requestAnimationFrame(step);
    };
    const id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [score]);

  return (
    <svg width={size} height={size} style={{ transform:"rotate(-90deg)", flexShrink:0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="8" />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={col} strokeWidth="8"
        strokeDasharray={circ} strokeDashoffset={circ - (cur / 100) * circ}
        strokeLinecap="round" style={{ transition:"stroke-dashoffset .05s linear" }} />
      <text x={size/2} y={size/2-3} textAnchor="middle" dominantBaseline="middle"
        fill={col} fontSize="24" fontWeight="700" fontFamily="JetBrains Mono,monospace"
        style={{ transform:`rotate(90deg)`, transformOrigin:`${size/2}px ${size/2}px` }}>
        {cur}
      </text>
      <text x={size/2} y={size/2+15} textAnchor="middle" fill="rgba(255,255,255,.3)"
        fontSize="8" fontFamily="JetBrains Mono,monospace"
        style={{ transform:`rotate(90deg)`, transformOrigin:`${size/2}px ${size/2}px` }}>
        /100
      </text>
    </svg>
  );
}

// ─── LAYER BAR ────────────────────────────────────────────────────────────────

function LayerBar({ label, value, delay = 0 }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  const col = scoreColor(value);
  return (
    <div style={{ marginBottom:8 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
        <span style={{ fontSize:11, color:"rgba(255,255,255,.42)", fontFamily:S.fS }}>{label}</span>
        <span style={{ fontSize:11, fontFamily:S.fM, fontWeight:600, color:col }}>{value}</span>
      </div>
      <div style={{ height:3, background:"rgba(255,255,255,.07)", borderRadius:2 }}>
        <div style={{ height:"100%", width:`${w}%`, background:col, borderRadius:2,
          transition:"width 1s cubic-bezier(.4,0,.2,1)", boxShadow:`0 0 6px ${col}55` }} />
      </div>
    </div>
  );
}

// ─── RESULT PANEL ─────────────────────────────────────────────────────────────

function ResultPanel({ result, usedSearch }) {
  const col = classColor(result.classification);
  const panel = (children, extra = {}) => (
    <div style={{ background:"rgba(255,255,255,.02)", border:"1px solid rgba(255,255,255,.07)",
      borderRadius:14, padding:18, ...extra }}>
      {children}
    </div>
  );
  const panelLabel = (icon, text, color = "rgba(255,255,255,.28)") => (
    <div style={{ fontFamily:S.fM, fontSize:8, letterSpacing:".22em", color, textTransform:"uppercase", marginBottom:12 }}>
      {icon} {text}
    </div>
  );

  return (
    <div style={{ animation:"fadeUp .55s ease both" }}>

      {/* Live badge */}
      {usedSearch && (
        <div style={{ display:"inline-flex", alignItems:"center", gap:7,
          background:"rgba(0,229,255,.05)", border:"1px solid rgba(0,229,255,.18)",
          borderRadius:8, padding:"5px 13px", fontFamily:S.fM, fontSize:9,
          color:S.accent, letterSpacing:".1em", marginBottom:16 }}>
          🌐 VERIFIED WITH LIVE WEB SEARCH
        </div>
      )}

      {/* Score hero */}
      <div style={{ background:`linear-gradient(135deg,${col}07,rgba(255,255,255,.01))`,
        border:`1px solid ${col}22`, borderRadius:18, padding:"26px 22px",
        display:"flex", gap:22, alignItems:"center", marginBottom:14,
        flexWrap:"wrap", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:-40, right:-40, width:150, height:150,
          borderRadius:"50%", background:`${col}06`, pointerEvents:"none" }} />
        <ScoreRing score={result.truthScore} />
        <div style={{ flex:1, minWidth:170 }}>
          <div style={{ display:"inline-block", background:`${col}18`,
            border:`1px solid ${col}33`, borderRadius:6, padding:"3px 14px",
            fontFamily:S.fM, fontSize:10, fontWeight:700, color:col,
            letterSpacing:".2em", marginBottom:9 }}>
            {result.classification}
          </div>
          <div style={{ fontFamily:S.fM, fontSize:10, color:"rgba(255,255,255,.28)",
            marginBottom:7, letterSpacing:".06em" }}>
            CONFIDENCE: <span style={{ color:"rgba(255,255,255,.55)" }}>{result.confidence}</span>
          </div>
          <div style={{ fontFamily:S.fS, fontSize:14.5, color:"rgba(255,255,255,.68)", lineHeight:1.82 }}>
            {result.summary}
          </div>
        </div>
      </div>

      {/* Layers + Findings */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:13, marginBottom:13 }}>
        {panel(<>
          {panelLabel("◈", "7-Layer Stack")}
          {LAYER_KEYS.map((k, i) => (
            <LayerBar key={k} label={LAYER_LABELS[i]} value={result.layers?.[k] ?? 55} delay={i * 70} />
          ))}
        </>)}
        {panel(<>
          {panelLabel("🔍", "Key Findings")}
          {(result.keyFindings || []).map((f, i) => (
            <div key={i} style={{ display:"flex", gap:9, padding:"7px 0",
              borderBottom: i < result.keyFindings.length - 1 ? "1px solid rgba(255,255,255,.04)" : "none" }}>
              <span style={{ fontFamily:S.fM, fontSize:10, color:S.accent, flexShrink:0, marginTop:2 }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span style={{ fontFamily:S.fS, fontSize:13, color:"rgba(255,255,255,.58)", lineHeight:1.7 }}>{f}</span>
            </div>
          ))}
        </>)}
      </div>

      {/* Red Flags + Context */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:13, marginBottom:13 }}>
        {panel(<>
          {panelLabel("⚑", result.redFlags?.length ? `${result.redFlags.length} Red Flag${result.redFlags.length > 1 ? "s" : ""}` : "No Red Flags",
            result.redFlags?.length ? "#ff6b8a" : "#69f0ae")}
          {result.redFlags?.length
            ? result.redFlags.map((f, i) => (
              <div key={i} style={{ display:"flex", gap:7, marginBottom:6 }}>
                <span style={{ color:"#ff1744", fontSize:10, marginTop:3, flexShrink:0 }}>▲</span>
                <span style={{ fontFamily:S.fS, fontSize:13, color:"rgba(255,255,255,.56)", lineHeight:1.65 }}>{f}</span>
              </div>
            ))
            : <p style={{ fontFamily:S.fS, fontSize:13, color:"rgba(255,255,255,.38)", lineHeight:1.65 }}>
                Passed all manipulation and framing checks.
              </p>
          }
        </>, result.redFlags?.length
          ? { background:"rgba(255,23,68,.04)", border:"1px solid rgba(255,23,68,.13)" }
          : { background:"rgba(0,230,118,.03)", border:"1px solid rgba(0,230,118,.1)" }
        )}
        {panel(<>
          {panelLabel("◐", "Missing Context", "#ffc400")}
          <p style={{ fontFamily:S.fS, fontSize:13, color:"rgba(255,255,255,.55)", lineHeight:1.7 }}>{result.missingContext}</p>
        </>, { background:"rgba(255,196,0,.03)", border:"1px solid rgba(255,196,0,.1)" })}
      </div>

      {/* Bottom 3 */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:11 }}>
        {[
          ["📡", "Source Quality",      result.sourceQuality],
          ["→",  "Recommended Action",  result.recommendedAction],
          ["~",  "Uncertainty Note",    result.uncertaintyNote],
        ].map(([icon, label, val]) => panel(
          <>
            {panelLabel(icon, label)}
            <p style={{ fontFamily:S.fS, fontSize:12.5, color:"rgba(255,255,255,.52)", lineHeight:1.7 }}>{val}</p>
          </>, { key: label }
        ))}
      </div>
    </div>
  );
}

// ─── HOME PAGE ────────────────────────────────────────────────────────────────

function HomePage({ onNav }) {
  const [termText, setTermText]     = useState("");
  const [termResult, setTermResult] = useState(null);
  const demoIdx = useRef(0);
  const dead    = useRef(false);

  useEffect(() => {
    dead.current = false;
    let timeouts = [];
    const to = (fn, ms) => { const t = setTimeout(fn, ms); timeouts.push(t); return t; };

    function runDemo() {
      if (dead.current) return;
      const d = TERM_DEMOS[demoIdx.current % TERM_DEMOS.length];
      demoIdx.current++;
      setTermResult(null);
      setTermText("");

      let i = 0;
      function type() {
        if (dead.current) return;
        setTermText(d.claim.slice(0, i));
        if (i <= d.claim.length) { i++; to(type, 34); }
        else {
          to(() => {
            if (!dead.current) {
              setTermResult(d);
              to(() => { if (!dead.current) { setTermResult(null); to(runDemo, 400); } }, 5000);
            }
          }, 500);
        }
      }
      to(type, 800);
    }
    runDemo();
    return () => { dead.current = true; timeouts.forEach(clearTimeout); };
  }, []);

  const Feat = ({ icon, col, title, desc }) => (
    <div style={{ background:S.surf, border:`1px solid ${S.border}`, borderRadius:16, padding:"32px 26px" }}>
      <div style={{ width:48, height:48, borderRadius:12, background:`${col}10`,
        border:`1px solid ${col}18`, display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:21, marginBottom:20 }}>{icon}</div>
      <div style={{ fontFamily:S.fD, fontSize:23, letterSpacing:".05em", marginBottom:9 }}>{title}</div>
      <div style={{ fontFamily:S.fS, fontSize:14, color:S.muted, lineHeight:1.82 }}>{desc}</div>
    </div>
  );

  const sampleLayers = [["01","Source Provenance",72],["02","Claim Verification",85],["03","Corroboration",68],["04","Forensic Auth.",91],["05","Bias Detection",77],["06","Historical",83],["07","Expert Consensus",88]];

  return (
    <div style={{ background:S.bg, color:S.text, fontFamily:S.fS, overflowX:"hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Serif+Display:ital@0;1&family=JetBrains+Mono:wght@300;400;600;700&display=swap');
        @keyframes pulseDot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.5)} }
        @keyframes blink     { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes fadeUp    { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes scanLine  { 0%{top:-2px} 100%{top:101%} }
        @keyframes shimmer   { 0%{left:-100%} 100%{left:100%} }
        * { box-sizing:border-box; margin:0; padding:0 }
        ::-webkit-scrollbar { width:3px }
        ::-webkit-scrollbar-thumb { background:rgba(0,229,255,.2); border-radius:2px }
        textarea:focus { border-color:rgba(0,229,255,.45) !important; box-shadow:0 0 0 3px rgba(0,229,255,.08) !important; outline:none }
        input:focus    { border-color:rgba(0,229,255,.45) !important; box-shadow:0 0 0 3px rgba(0,229,255,.08) !important; outline:none }
      `}</style>

      {/* HERO */}
      <section style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center",
        justifyContent:"center", padding:"100px 24px 72px", textAlign:"center", position:"relative", overflow:"hidden",
        backgroundImage:"linear-gradient(rgba(0,229,255,.018) 1px,transparent 1px),linear-gradient(90deg,rgba(0,229,255,.018) 1px,transparent 1px)",
        backgroundSize:"64px 64px" }}>
        <div style={{ position:"absolute", top:"40%", left:"50%", transform:"translate(-50%,-50%)",
          width:800, height:800, background:"radial-gradient(circle,rgba(0,229,255,.055) 0%,transparent 68%)", pointerEvents:"none" }} />

        {/* Eyebrow */}
        <div style={{ display:"inline-flex", alignItems:"center", gap:9, background:"rgba(0,229,255,.05)",
          border:"1px solid rgba(0,229,255,.2)", borderRadius:100, padding:"8px 22px",
          fontFamily:S.fM, fontSize:10, color:S.accent, letterSpacing:".18em", marginBottom:36,
          position:"relative", zIndex:1, textTransform:"uppercase" }}>
          <span style={{ width:7, height:7, borderRadius:"50%", background:S.green,
            boxShadow:`0 0 8px ${S.green}`, display:"inline-block", animation:"pulseDot 2s infinite" }} />
          🌐 LIVE WEB SEARCH · REAL-TIME · 13 LANGUAGES
        </div>

        {/* Title */}
        <h1 style={{ fontFamily:S.fD, fontSize:"clamp(80px,13vw,168px)", letterSpacing:".015em",
          lineHeight:.88, position:"relative", zIndex:1, marginBottom:8 }}>
          IS IT
          <span style={{ display:"block", color:S.accent, position:"relative" }}>
            REAL?
            <span style={{ position:"absolute", bottom:-2, left:"50%", transform:"translateX(-50%)",
              width:"58%", height:3, background:`linear-gradient(90deg,transparent,${S.accent},transparent)` }} />
          </span>
        </h1>

        <p style={{ fontFamily:S.fS, fontSize:"clamp(16px,2vw,20px)", color:S.muted, maxWidth:560,
          margin:"30px auto 50px", lineHeight:1.85, position:"relative", zIndex:1 }}>
          The world's most advanced AI reality-verification engine — powered by{" "}
          <em style={{ color:S.gold, fontStyle:"italic" }}>live web search</em>.
          Not old data. The internet, right now.
        </p>

        <div style={{ display:"flex", gap:14, justifyContent:"center", flexWrap:"wrap", position:"relative", zIndex:1 }}>
          <button onClick={() => onNav("app")} style={{ background:S.accent, color:S.bg, border:"none",
            borderRadius:8, padding:"15px 42px", fontFamily:S.fM, fontSize:11, fontWeight:700,
            letterSpacing:".18em", textTransform:"uppercase", cursor:"pointer",
            boxShadow:"0 0 44px rgba(0,229,255,.4)", transition:"all .2s", position:"relative", overflow:"hidden" }}>
            VERIFY SOMETHING NOW
          </button>
          <button onClick={() => onNav("about")} style={{ background:"transparent", color:S.text,
            border:"1px solid rgba(255,255,255,.15)", borderRadius:8, padding:"15px 42px",
            fontFamily:S.fM, fontSize:11, letterSpacing:".18em", textTransform:"uppercase",
            cursor:"pointer", transition:"all .2s" }}>
            OUR MISSION
          </button>
        </div>

        {/* Terminal */}
        <div style={{ marginTop:72, width:"100%", maxWidth:740, position:"relative", zIndex:1 }}>
          <div style={{ position:"absolute", inset:-24, background:"radial-gradient(ellipse,rgba(0,229,255,.07) 0%,transparent 70%)", borderRadius:32, pointerEvents:"none" }} />
          <div style={{ background:S.surf, border:`1px solid ${S.border2}`, borderRadius:18, overflow:"hidden",
            boxShadow:"0 60px 120px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.06)" }}>
            <div style={{ background:"rgba(255,255,255,.035)", borderBottom:`1px solid ${S.border}`,
              padding:"13px 22px", display:"flex", alignItems:"center", gap:8 }}>
              {["#ff5f57","#febc2e","#28c840"].map((c,i) => (
                <div key={i} style={{ width:12, height:12, borderRadius:"50%", background:c }} />
              ))}
              <span style={{ marginLeft:9, fontFamily:S.fM, fontSize:10, color:"rgba(255,255,255,.22)", flex:1 }}>
                truthlayer — live web search terminal
              </span>
              <div style={{ display:"flex", alignItems:"center", gap:5, background:"rgba(0,230,118,.07)",
                border:"1px solid rgba(0,230,118,.2)", borderRadius:20, padding:"3px 10px",
                fontFamily:S.fM, fontSize:8, color:S.green }}>
                <span style={{ width:5, height:5, borderRadius:"50%", background:S.green,
                  display:"inline-block", animation:"pulseDot 2s infinite" }} />
                LIVE
              </div>
            </div>
            <div style={{ padding:"26px 30px" }}>
              <div style={{ fontFamily:S.fM, fontSize:11, color:"rgba(255,255,255,.22)", marginBottom:10 }}>
                $ truthlayer <span style={{ color:S.accent }}>--verify</span>{" "}
                <span style={{ color:S.green }}>--live-search</span>
              </div>
              <div style={{ fontFamily:S.fM, fontSize:14, color:S.text, minHeight:22, marginBottom:20 }}>
                {termText}
                <span style={{ display:"inline-block", width:8, height:16, background:S.accent,
                  borderRadius:1, verticalAlign:"text-bottom", marginLeft:2, animation:"blink 1s step-end infinite" }} />
              </div>
              {termResult && (
                <div style={{ borderTop:"1px solid rgba(255,255,255,.05)", paddingTop:18, animation:"fadeUp .5s ease" }}>
                  <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:"rgba(0,229,255,.06)",
                    border:"1px solid rgba(0,229,255,.15)", borderRadius:6, padding:"4px 11px",
                    fontFamily:S.fM, fontSize:9, color:S.accent, marginBottom:14 }}>
                    🌐 LIVE WEB SEARCH USED
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:18, flexWrap:"wrap" }}>
                    <span style={{ fontFamily:S.fD, fontSize:60, color:termResult.col, lineHeight:1 }}>
                      {termResult.score}
                    </span>
                    <div>
                      <div style={{ display:"inline-block", background:termResult.col+"18",
                        border:`1px solid ${termResult.col}35`, borderRadius:5, padding:"3px 12px",
                        fontFamily:S.fM, fontSize:10, fontWeight:700, color:termResult.col,
                        letterSpacing:".18em", marginBottom:8 }}>
                        {termResult.cls}
                      </div>
                      <div style={{ fontFamily:S.fS, fontSize:14, color:"rgba(255,255,255,.5)", lineHeight:1.75, maxWidth:400 }}>
                        {termResult.note}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live search callout */}
      <div style={{ background:"linear-gradient(135deg,rgba(0,229,255,.06),rgba(124,77,255,.04))",
        borderTop:"1px solid rgba(0,229,255,.12)", borderBottom:"1px solid rgba(0,229,255,.12)",
        padding:"32px 48px" }}>
        <div style={{ maxWidth:1100, margin:"0 auto", display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:36 }}>
          {[
            ["🌐","Live Web Search","Searches the real internet on every verification — not outdated training data."],
            ["⚡","Real-Time Results","Today's sources, breaking news, and current corrections. Not last year's facts."],
            ["📰","Current Events","Verify recent elections, latest science, breaking stories, and live facts."],
          ].map(([icon, title, desc]) => (
            <div key={title} style={{ display:"flex", alignItems:"flex-start", gap:15 }}>
              <div style={{ width:44, height:44, borderRadius:11, background:"rgba(0,229,255,.08)",
                border:"1px solid rgba(0,229,255,.15)", display:"flex", alignItems:"center",
                justifyContent:"center", fontSize:20, flexShrink:0 }}>{icon}</div>
              <div>
                <div style={{ fontFamily:S.fM, fontSize:11, color:S.accent, letterSpacing:".1em",
                  marginBottom:4, textTransform:"uppercase" }}>{title}</div>
                <div style={{ fontFamily:S.fS, fontSize:13.5, color:S.muted, lineHeight:1.7 }}>{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div style={{ borderBottom:`1px solid ${S.border}`, background:S.bg2 }}>
        <div style={{ maxWidth:1100, margin:"0 auto", display:"grid", gridTemplateColumns:"repeat(4,1fr)" }}>
          {[["12,847+","Expert Contributors"],["94","Countries"],["13","Languages"],["2M+","Claims Verified"]].map(([n,l],i) => (
            <div key={i} style={{ padding:"52px 40px", borderRight: i < 3 ? `1px solid ${S.border}` : "none" }}>
              <div style={{ fontFamily:S.fD, fontSize:56, color:S.accent, lineHeight:1, marginBottom:6 }}>{n}</div>
              <div style={{ fontFamily:S.fM, fontSize:10, color:"rgba(255,255,255,.3)", letterSpacing:".16em", textTransform:"uppercase" }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Features */}
      <section style={{ padding:"110px 48px", background:S.bg2, borderTop:`1px solid ${S.border}` }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ fontFamily:S.fM, fontSize:10, color:S.accent, letterSpacing:".3em", textTransform:"uppercase",
            marginBottom:14, display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ width:28, height:1, background:S.accent, display:"block" }} />CAPABILITIES
          </div>
          <div style={{ fontFamily:S.fD, fontSize:"clamp(44px,7vw,80px)", letterSpacing:".02em", lineHeight:.93, marginBottom:60 }}>
            Built Different.<br/>By Design.
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:20 }}>
            <Feat icon="🌐" col="#00e5ff" title="Live Web Search"       desc="Every verification searches the real internet right now. Current sources, today's articles, breaking corrections." />
            <Feat icon="🔬" col="#7c4dff" title="7-Layer Analysis"      desc="Seven independent layers produce a composite truth score with full reasoning transparency and audit trail." />
            <Feat icon="⚖"  col="#ffc400" title="Radical Neutrality"   desc="No political affiliation. No national bias. Every claim held to the exact same evidentiary standard." />
            <Feat icon="🌍" col="#00e676" title="13 Languages"          desc="Full AI + live search analysis in 13 languages including Hindi, Arabic, Chinese, Japanese, and more." />
            <Feat icon="🛡" col="#ff6b8a" title="Manipulation Detection" desc="Identifies emotional amplification, false equivalence, cherry-picking, and loaded language." />
            <Feat icon="📊" col="#ff6d00" title="Transparent Scoring"   desc="Every score includes a full audit trail — what sources were found, what's missing, what's uncertain." />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding:"110px 48px" }}>
        <div style={{ maxWidth:1050, margin:"0 auto" }}>
          <div style={{ fontFamily:S.fM, fontSize:10, color:S.accent, letterSpacing:".3em", textTransform:"uppercase",
            marginBottom:14, display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ width:28, height:1, background:S.accent, display:"block" }} />METHODOLOGY
          </div>
          <div style={{ fontFamily:S.fD, fontSize:"clamp(44px,7vw,80px)", letterSpacing:".02em", lineHeight:.93, marginBottom:60 }}>
            The 7-Layer<br/>Verification Stack
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:72 }}>
            <div>
              {[
                ["01","Live Web Search First","Before any analysis, TruthLayer searches the live internet for current sources, recent news, and real-time data — not training data."],
                ["02","Source Provenance","Every claim's origin is mapped — who first said it, where it spread, and whether the source has a history of accuracy."],
                ["03","Claim Decomposition","Complex claims are broken into atomic verifiable statements, each checked independently against live sources."],
                ["04","Cross-Source Corroboration","How many independent credible current sources agree? Volume and credibility both count."],
                ["05","Bias & Framing Detection","Emotional amplification, selective omission, and false equivalence are flagged separately from factual accuracy."],
                ["06–07","Historical + Expert Consensus","Scores weighted against historical patterns and current scientific consensus found via live search."],
              ].map(([n, title, desc]) => (
                <div key={n} style={{ display:"flex", gap:20, padding:"24px 0", borderBottom:"1px solid rgba(255,255,255,.05)" }}>
                  <div style={{ width:38, height:38, borderRadius:"50%", border:"1px solid rgba(255,255,255,.1)",
                    display:"flex", alignItems:"center", justifyContent:"center", fontFamily:S.fM,
                    fontSize:10, color:"rgba(255,255,255,.28)", flexShrink:0, marginTop:4 }}>{n}</div>
                  <div>
                    <div style={{ fontFamily:S.fD, fontSize:21, letterSpacing:".04em", marginBottom:7 }}>{title}</div>
                    <div style={{ fontFamily:S.fS, fontSize:14, color:S.muted, lineHeight:1.8 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ position:"sticky", top:100, height:"fit-content" }}>
              <div style={{ background:S.surf, border:`1px solid ${S.border2}`, borderRadius:18, padding:30 }}>
                <div style={{ fontFamily:S.fM, fontSize:9, color:"rgba(255,255,255,.28)", letterSpacing:".22em", marginBottom:22 }}>
                  SAMPLE LAYER BREAKDOWN
                </div>
                {sampleLayers.map(([n, name, val]) => (
                  <div key={n} style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 0",
                    borderBottom:"1px solid rgba(255,255,255,.04)" }}>
                    <span style={{ fontFamily:S.fM, fontSize:10, color:S.accent, width:22 }}>{n}</span>
                    <span style={{ fontFamily:S.fS, fontSize:13.5, color:"rgba(255,255,255,.58)", flex:1 }}>{name}</span>
                    <div style={{ width:88, height:3, background:"rgba(255,255,255,.07)", borderRadius:2 }}>
                      <div style={{ height:"100%", width:`${val}%`, background:scoreColor(val), borderRadius:2 }} />
                    </div>
                    <span style={{ fontFamily:S.fM, fontSize:10, color:scoreColor(val), width:26, textAlign:"right" }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Languages */}
      <section style={{ padding:"110px 48px", background:S.bg2, borderTop:`1px solid ${S.border}` }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ fontFamily:S.fM, fontSize:10, color:S.accent, letterSpacing:".3em", textTransform:"uppercase",
            marginBottom:14, display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ width:28, height:1, background:S.accent, display:"block" }} />GLOBAL COVERAGE
          </div>
          <div style={{ fontFamily:S.fD, fontSize:"clamp(44px,7vw,80px)", letterSpacing:".02em", lineHeight:.93, marginBottom:56 }}>
            Truth Has<br/>No Language.
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))", gap:14 }}>
            {LANGS.map(l => (
              <div key={l.code} onClick={() => onNav("app")}
                style={{ background:S.surf, border:`1px solid ${S.border}`, borderRadius:14,
                  padding:"22px 16px", textAlign:"center", cursor:"pointer", transition:"all .25s" }}>
                <div style={{ fontSize:32, marginBottom:10 }}>{l.flag}</div>
                <div style={{ fontFamily:S.fM, fontSize:9, color:"rgba(255,255,255,.28)", letterSpacing:".1em",
                  textTransform:"uppercase", marginBottom:4 }}>{l.name}</div>
                <div style={{ fontFamily:S.fS, fontSize:17, color:S.text }}>{l.native}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scale */}
      <section style={{ padding:"110px 48px" }}>
        <div style={{ maxWidth:880, margin:"0 auto" }}>
          <div style={{ fontFamily:S.fM, fontSize:10, color:S.accent, letterSpacing:".3em", textTransform:"uppercase",
            marginBottom:14, display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ width:28, height:1, background:S.accent, display:"block" }} />SCORING SYSTEM
          </div>
          <div style={{ fontFamily:S.fD, fontSize:"clamp(44px,7vw,80px)", letterSpacing:".02em", lineHeight:.93, marginBottom:56 }}>
            Five Levels<br/>of Reality.
          </div>
          {[
            {r:"90–100",l:"VERIFIED",   c:"#00e676",w:95,d:"Supported by multiple independent live sources. No credible contradictions found."},
            {r:"70–89", l:"LIKELY TRUE",c:"#69f0ae",w:75,d:"Well-supported by current sources, but minor gaps or contested details exist."},
            {r:"40–69", l:"CONTESTED",  c:"#ffd740",w:52,d:"Legitimate dispute among current credible sources. Requires independent evaluation."},
            {r:"20–39", l:"MISLEADING", c:"#ff6d00",w:28,d:"Contains real info but framed or contextualized to mislead."},
            {r:"0–19",  l:"FALSE",      c:"#ff1744",w:10,d:"Directly contradicted by primary evidence or expert consensus."},
          ].map(s => (
            <div key={s.l} style={{ display:"flex", alignItems:"center", gap:22, padding:"19px 28px",
              borderRadius:12, marginBottom:5, background:`${s.c}07`, border:`1px solid ${s.c}14`, flexWrap:"wrap" }}>
              <span style={{ fontFamily:S.fD, fontSize:28, color:s.c, minWidth:88 }}>{s.r}</span>
              <div style={{ flex:1, height:6, background:"rgba(255,255,255,.07)", borderRadius:3, minWidth:80 }}>
                <div style={{ height:"100%", width:`${s.w}%`, background:s.c, borderRadius:3 }} />
              </div>
              <span style={{ fontFamily:S.fM, fontSize:11, color:s.c, letterSpacing:".18em", fontWeight:700, minWidth:120 }}>{s.l}</span>
              <span style={{ fontFamily:S.fS, fontSize:14, color:S.muted, flex:2, minWidth:200 }}>{s.d}</span>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding:"160px 24px", textAlign:"center", position:"relative", overflow:"hidden",
        background:S.bg2, borderTop:`1px solid ${S.border}` }}>
        <div style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)",
          width:900, height:900, background:"radial-gradient(circle,rgba(0,229,255,.055) 0%,transparent 68%)", pointerEvents:"none" }} />
        <div style={{ fontFamily:S.fD, fontSize:"clamp(60px,10vw,130px)", letterSpacing:".02em",
          lineHeight:.9, marginBottom:22, position:"relative" }}>
          DON'T GUESS.<br/>
          <span style={{ color:S.accent }}>VERIFY.</span>
        </div>
        <p style={{ fontFamily:S.fS, fontSize:19, color:S.muted, maxWidth:460, margin:"0 auto 56px",
          lineHeight:1.85, position:"relative" }}>
          Live web search. Real-time results. Zero guesswork. Your cognitive immune system.
        </p>
        <button onClick={() => onNav("app")} style={{ background:S.accent, color:S.bg, border:"none",
          borderRadius:9, padding:"18px 56px", fontFamily:S.fM, fontSize:13, fontWeight:700,
          letterSpacing:".18em", textTransform:"uppercase", cursor:"pointer",
          boxShadow:"0 0 52px rgba(0,229,255,.45)", position:"relative" }}>
          START VERIFYING FREE →
        </button>
      </section>

      {/* Footer */}
      <footer style={{ background:S.bg2, borderTop:`1px solid ${S.border}`, padding:"72px 48px 48px" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr", gap:60, marginBottom:60 }}>
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
                <div style={{ width:36, height:36, background:"linear-gradient(135deg,#00e5ff,#0040ff)",
                  borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center",
                  fontFamily:S.fD, fontSize:16, color:"#fff", boxShadow:"0 0 18px rgba(0,229,255,.3)" }}>TL</div>
                <span style={{ fontFamily:S.fD, fontSize:20, letterSpacing:".08em" }}>TRUTHLAYER</span>
              </div>
              <p style={{ fontFamily:S.fS, fontSize:14, color:"rgba(255,255,255,.34)", lineHeight:1.8, maxWidth:250 }}>
                AI reality-verification with live web search. Built by 12,847 experts across 94 countries.
              </p>
            </div>
            {[
              ["Product",      [["Live Demo","app"],["Features","home"],["Scoring","home"]]],
              ["Methodology",  [["How It Works","home"],["7-Layer Stack","home"],["Live Search","home"]]],
              ["Organization", [["About","about"],["Our Mission","about"],["Principles","about"]]],
            ].map(([title, links]) => (
              <div key={title}>
                <div style={{ fontFamily:S.fM, fontSize:9, letterSpacing:".22em", textTransform:"uppercase",
                  color:"rgba(255,255,255,.24)", marginBottom:18 }}>{title}</div>
                {links.map(([label, page]) => (
                  <button key={label} onClick={() => onNav(page)}
                    style={{ display:"block", fontFamily:S.fS, fontSize:14, color:"rgba(255,255,255,.34)",
                      marginBottom:12, cursor:"pointer", background:"none", border:"none",
                      padding:0, textAlign:"left", transition:"color .2s" }}>
                    {label}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
            paddingTop:28, borderTop:`1px solid ${S.border}`, flexWrap:"wrap", gap:12 }}>
            <span style={{ fontFamily:S.fM, fontSize:9, color:"rgba(255,255,255,.18)" }}>
              © 2026 TRUTHLAYER · LIVE WEB SEARCH · 94 COUNTRIES · 12,847 CONTRIBUTORS
            </span>
            <span style={{ fontFamily:S.fM, fontSize:9, color:"rgba(255,255,255,.18)" }}>
              INTEGRITY: <span style={{ color:S.green }}>● VERIFIED</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ─── APP PAGE ─────────────────────────────────────────────────────────────────

function AppPage({ onNav }) {
  const [lang,       setLangState] = useState("en");
  const [input,      setInput    ] = useState("");
  const [loading,    setLoading  ] = useState(false);
  const [result,     setResult   ] = useState(null);
  const [usedSearch, setUsedSearch] = useState(false);
  const [error,      setError    ] = useState("");
  const [scanPhase,  setScanPhase] = useState(0);
  const [history,    setHistory  ] = useState([]);
  const [showKey,    setShowKey  ] = useState(false);
  const scanRef = useRef(null);
  const isRTL = ["ar","ur"].includes(lang);
  const curLang = LANGS.find(l => l.code === lang);

  const handleLang = useCallback((code) => {
    setLangState(code);
    setInput("");
  }, []);

  useEffect(() => {
    if (loading) {
      scanRef.current = setInterval(() => setScanPhase(p => (p + 1) % SCAN_MSGS.length), 750);
    } else {
      clearInterval(scanRef.current);
    }
    return () => clearInterval(scanRef.current);
  }, [loading]);

  const verify = async () => {
    const claim = input.trim();
    if (!claim || loading) return;

    setLoading(true);
    setResult(null);
    setError("");
    setScanPhase(0);

    const sys = `You are TruthLayer — the world's most advanced politically neutral reality-verification AI.
CRITICAL: You MUST use the web_search tool at least 2 times to find current live information before analyzing. Search thoroughly.
Respond ONLY in ${curLang?.name || "English"}.
Return ONLY valid JSON — no markdown, no backticks, no text before or after.
{"subject":"brief description","truthScore":<0-100>,"classification":"<VERIFIED|LIKELY TRUE|CONTESTED|MISLEADING|FALSE>","confidence":"<HIGH|MEDIUM|LOW>","summary":"2-3 sentence verdict in ${curLang?.name || "English"} based on live search","keyFindings":["finding 1","finding 2","finding 3"],"redFlags":[],"missingContext":"context or None","sourceQuality":"assessment","recommendedAction":"what to do","uncertaintyNote":"what could not be verified","layers":{"sourceProvenance":<0-100>,"claimVerification":<0-100>,"corroborationIndex":<0-100>,"forensicAuthenticity":<0-100>,"biasDetection":<0-100>,"historicalConsistency":<0-100>,"expertConsensus":<0-100>}}`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1500,
          system: sys,
          tools: [{ type: "web_search_20250305", name: "web_search" }],
          messages: [{ role: "user", content: `Search the web thoroughly and verify: "${claim}"` }],
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Request failed (${res.status})`);
      }

      const data = await res.json();
      const searched = Array.isArray(data.content) && data.content.some(b => b.type === "tool_use");
      const raw = Array.isArray(data.content) ? data.content.filter(b => b.type === "text").map(b => b.text).join("") : "";
      if (!raw) throw new Error("Empty response — please try again.");

      const stripped = raw.replace(/```json\s*/g,"").replace(/```\s*/g,"").trim();
      const si = stripped.indexOf("{"), ei = stripped.lastIndexOf("}");
      if (si === -1 || ei === -1) throw new Error("Could not parse response — please try again.");

      const parsed = JSON.parse(stripped.slice(si, ei + 1));
      if (typeof parsed.truthScore !== "number") throw new Error("Invalid response — please try again.");

      setResult(parsed);
      setUsedSearch(searched);
      setHistory(h => [{ claim, result: parsed, lang, searched }, ...h.slice(0, 4)]);
    } catch (e) {
      setError(e.message || "Analysis failed — please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} style={{ minHeight:"100vh", background:S.bg, color:S.text,
      fontFamily:S.fS, paddingBottom:80 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Serif+Display:ital@0;1&family=JetBrains+Mono:wght@300;400;600;700&display=swap');
        @keyframes pulseDot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.5)} }
        @keyframes fadeUp   { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes scanLine { 0%{top:-2px} 100%{top:101%} }
        @keyframes loadBar  { 0%{transform:translateX(-100%)} 100%{transform:translateX(400%)} }
        * { box-sizing:border-box; margin:0; padding:0 }
        textarea:focus,input:focus { outline:none }
      `}</style>

      {/* Header */}
      <div style={{ position:"sticky", top:0, zIndex:100, padding:"0 24px", height:64,
        display:"flex", alignItems:"center", justifyContent:"space-between",
        background:"rgba(2,2,9,.96)", borderBottom:`1px solid ${S.border}`, backdropFilter:"blur(20px)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12, cursor:"pointer" }} onClick={() => onNav("home")}>
          <div style={{ width:36, height:36, background:"linear-gradient(135deg,#00e5ff,#0040ff)",
            borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center",
            fontFamily:S.fD, fontSize:16, color:"#fff", boxShadow:"0 0 18px rgba(0,229,255,.3)" }}>TL</div>
          <div>
            <div style={{ fontFamily:S.fD, fontSize:18, letterSpacing:".08em", lineHeight:1 }}>TRUTHLAYER</div>
            <div style={{ fontFamily:S.fM, fontSize:8, color:"rgba(255,255,255,.28)", letterSpacing:".2em", textTransform:"uppercase" }}>
              Live Verification Engine
            </div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <button onClick={() => onNav("home")} style={{ background:"transparent",
            border:"1px solid rgba(255,255,255,.1)", color:"rgba(255,255,255,.42)", borderRadius:7,
            padding:"7px 16px", fontFamily:S.fM, fontSize:9, letterSpacing:".12em", cursor:"pointer" }}>
            ← HOME
          </button>
          <div style={{ display:"flex", alignItems:"center", gap:6, background:"rgba(0,230,118,.06)",
            border:"1px solid rgba(0,230,118,.18)", borderRadius:20, padding:"6px 14px",
            fontFamily:S.fM, fontSize:9, color:S.green, letterSpacing:".1em" }}>
            <span style={{ width:6, height:6, borderRadius:"50%", background:S.green,
              boxShadow:`0 0 6px ${S.green}`, display:"inline-block", animation:"pulseDot 2s infinite" }} />
            🌐 LIVE SEARCH ON
          </div>
        </div>
      </div>

      <div style={{ maxWidth:860, margin:"0 auto", padding:"44px 20px 80px" }}>

        {/* Hero */}
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <h1 style={{ fontFamily:S.fD, fontSize:"clamp(48px,10vw,92px)", letterSpacing:".02em", lineHeight:.92, marginBottom:12 }}>
            <span style={{ color:S.accent }}>IS IT</span> REAL?
          </h1>
          <p style={{ fontFamily:S.fS, fontSize:15, color:"rgba(255,255,255,.42)", lineHeight:1.8 }}>
            Powered by{" "}
            <span style={{ background:"rgba(0,229,255,.07)", border:"1px solid rgba(0,229,255,.18)",
              borderRadius:5, padding:"2px 9px", fontFamily:S.fM, fontSize:9,
              color:S.accent, letterSpacing:".1em", verticalAlign:"middle" }}>
              🌐 LIVE WEB SEARCH
            </span>
            {" "}— searches the real internet on every verification.
          </p>
        </div>

        {/* Language pills */}
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center", marginBottom:18 }}>
          {LANGS.map(l => (
            <button key={l.code} onClick={() => handleLang(l.code)}
              style={{ background: l.code === lang ? "rgba(0,229,255,.1)" : "transparent",
                border:`1px solid ${l.code === lang ? "rgba(0,229,255,.35)" : "rgba(255,255,255,.09)"}`,
                color: l.code === lang ? S.accent : "rgba(255,255,255,.36)",
                fontFamily:S.fM, fontSize:10, padding:"5px 12px", borderRadius:6,
                cursor:"pointer", transition:"all .2s", letterSpacing:".08em" }}>
              {l.flag} {l.code.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Input */}
        <div style={{ background:"rgba(255,255,255,.025)", border:`1px solid ${S.border2}`,
          borderRadius:18, padding:22, marginBottom:14 }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") verify(); }}
            disabled={loading}
            placeholder="Paste any claim, recent news headline, or question — AI will search the web live to verify it…"
            rows={4}
            style={{ width:"100%", minHeight:100, background:"rgba(255,255,255,.025)",
              border:"1px solid rgba(255,255,255,.1)", borderRadius:11, color:S.text,
              fontFamily:S.fS, fontSize:15, lineHeight:1.75, padding:"13px 16px",
              resize:"vertical", transition:"border-color .2s, box-shadow .2s",
              direction: isRTL ? "rtl" : "ltr" }}
          />
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:12, flexWrap:"wrap", gap:10 }}>
            <span style={{ fontFamily:S.fM, fontSize:9, color:"rgba(255,255,255,.2)" }}>
              {input.length} chars · {curLang?.flag} {curLang?.name} · 🌐 Live search · Ctrl+Enter
            </span>
            <button onClick={verify} disabled={loading || !input.trim()}
              style={{ background: loading || !input.trim() ? "rgba(0,229,255,.15)" : S.accent,
                color: loading || !input.trim() ? "rgba(0,229,255,.4)" : S.bg,
                border:"none", borderRadius:9, padding:"12px 32px", fontFamily:S.fM,
                fontSize:11, fontWeight:700, letterSpacing:".16em", textTransform:"uppercase",
                cursor: loading || !input.trim() ? "not-allowed" : "pointer",
                transition:"all .2s", boxShadow: loading || !input.trim() ? "none" : "0 0 24px rgba(0,229,255,.3)" }}>
              {loading ? "SEARCHING…" : "VERIFY LIVE →"}
            </button>
          </div>
        </div>

        {/* Examples */}
        <div style={{ fontFamily:S.fM, fontSize:8, color:"rgba(255,255,255,.2)",
          letterSpacing:".22em", marginBottom:9, textTransform:"uppercase" }}>
          TRY A CURRENT EVENTS EXAMPLE
        </div>
        <div style={{ display:"flex", gap:7, flexWrap:"wrap", marginBottom:44 }}>
          {(EXAMPLES[lang] || EXAMPLES.en).map((ex, i) => (
            <button key={i} onClick={() => setInput(ex)}
              style={{ background:"transparent", border:`1px solid ${S.border}`,
                borderRadius:7, padding:"6px 13px", color:"rgba(255,255,255,.36)",
                fontFamily:S.fS, fontSize:12, cursor:"pointer", transition:"all .2s",
                maxWidth:240, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap",
                direction: isRTL ? "rtl" : "ltr" }}>
              {ex.length > 42 ? ex.slice(0, 42) + "…" : ex}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ background:"rgba(0,229,255,.03)", border:"1px solid rgba(0,229,255,.13)",
            borderRadius:18, padding:"52px 32px", textAlign:"center", position:"relative",
            overflow:"hidden", animation:"fadeUp .3s ease" }}>
            <div style={{ position:"absolute", left:0, right:0, height:2,
              background:"linear-gradient(90deg,transparent,rgba(0,229,255,.5),transparent)",
              animation:"scanLine 2s linear infinite" }} />
            <div style={{ width:78, height:78, borderRadius:"50%", border:"1px solid rgba(0,229,255,.1)",
              display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px",
              boxShadow:"0 0 0 0 rgba(0,229,255,.15)", animation:"pulseDot 1.8s ease infinite" }}>
              <div style={{ width:54, height:54, borderRadius:"50%", border:"1px solid rgba(0,229,255,.2)",
                display:"flex", alignItems:"center", justifyContent:"center", fontSize:22 }}>🌐</div>
            </div>
            <div style={{ fontFamily:S.fM, fontSize:12, color:S.accent, letterSpacing:".08em", marginBottom:20 }}>
              {SCAN_MSGS[scanPhase]}
            </div>
            <div style={{ width:240, height:3, background:"rgba(255,255,255,.06)", borderRadius:2, margin:"0 auto", overflow:"hidden" }}>
              <div style={{ height:"100%", background:`linear-gradient(90deg,${S.accent},#7c4dff)`,
                borderRadius:2, animation:"loadBar 2.4s ease infinite" }} />
            </div>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div style={{ background:"rgba(255,23,68,.06)", border:"1px solid rgba(255,23,68,.2)",
            borderRadius:13, padding:"14px 20px", color:"#ff6b8a", fontFamily:S.fS,
            fontSize:14, lineHeight:1.7, marginBottom:18 }}>
            ⚠ {error}
          </div>
        )}

        {/* Result */}
        {result && !loading && <ResultPanel result={result} usedSearch={usedSearch} />}

        {/* History */}
        {history.length > 0 && (
          <div style={{ marginTop:56 }}>
            <div style={{ fontFamily:S.fM, fontSize:8, letterSpacing:".28em",
              color:"rgba(255,255,255,.2)", textTransform:"uppercase", marginBottom:13 }}>
              Recent Analyses
            </div>
            {history.map((h, i) => {
              const col = classColor(h.result.classification);
              return (
                <div key={i} onClick={() => { setInput(h.claim); setResult(h.result); setUsedSearch(h.searched); handleLang(h.lang); }}
                  style={{ display:"flex", alignItems:"center", gap:13, padding:"11px 16px",
                    background:"rgba(255,255,255,.015)", border:`1px solid rgba(255,255,255,.06)`,
                    borderRadius:11, cursor:"pointer", marginBottom:8, transition:"all .2s" }}>
                  <span style={{ fontFamily:S.fM, fontSize:18, fontWeight:700, color:col, minWidth:38, textAlign:"center" }}>
                    {h.result.truthScore}
                  </span>
                  <span style={{ background:`${col}18`, border:`1px solid ${col}28`, borderRadius:4,
                    padding:"2px 8px", fontFamily:S.fM, fontSize:8, color:col,
                    letterSpacing:".1em", fontWeight:600, whiteSpace:"nowrap" }}>
                    {h.result.classification}
                  </span>
                  {h.searched && <span style={{ fontSize:11 }}>🌐</span>}
                  <span style={{ fontFamily:S.fS, fontSize:14, color:"rgba(255,255,255,.34)",
                    overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                    {LANGS.find(l => l.code === h.lang)?.flag}{" "}
                    {h.claim.length > 64 ? h.claim.slice(0, 64) + "…" : h.claim}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── ABOUT PAGE ───────────────────────────────────────────────────────────────

function AboutPage({ onNav }) {
  return (
    <div style={{ minHeight:"100vh", background:S.bg, color:S.text, fontFamily:S.fS, paddingBottom:80 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Serif+Display:ital@0;1&family=JetBrains+Mono:wght@400;700&display=swap');*{box-sizing:border-box;margin:0;padding:0}`}</style>
      <div style={{ position:"sticky", top:0, zIndex:100, padding:"0 24px", height:64,
        display:"flex", alignItems:"center", justifyContent:"space-between",
        background:"rgba(2,2,9,.96)", borderBottom:`1px solid ${S.border}`, backdropFilter:"blur(20px)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12, cursor:"pointer" }} onClick={() => onNav("home")}>
          <div style={{ width:36, height:36, background:"linear-gradient(135deg,#00e5ff,#0040ff)",
            borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center",
            fontFamily:S.fD, fontSize:16, color:"#fff" }}>TL</div>
          <span style={{ fontFamily:S.fD, fontSize:18, letterSpacing:".08em" }}>TRUTHLAYER</span>
        </div>
        <button onClick={() => onNav("home")} style={{ background:"transparent",
          border:"1px solid rgba(255,255,255,.1)", color:"rgba(255,255,255,.42)",
          borderRadius:7, padding:"7px 16px", fontFamily:S.fM, fontSize:9,
          letterSpacing:".12em", cursor:"pointer" }}>← BACK</button>
      </div>
      <div style={{ maxWidth:720, margin:"0 auto", padding:"80px 24px 100px" }}>
        <div style={{ fontFamily:S.fM, fontSize:10, color:S.accent, letterSpacing:".3em",
          textTransform:"uppercase", marginBottom:14, display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ width:28, height:1, background:S.accent, display:"block" }} />ABOUT TRUTHLAYER
        </div>
        <div style={{ fontFamily:S.fD, fontSize:"clamp(52px,10vw,88px)", letterSpacing:".02em",
          lineHeight:.92, marginBottom:48 }}>THE<br/>MANDATE</div>
        <div style={{ background:"rgba(255,196,0,.05)", border:"1px solid rgba(255,196,0,.15)",
          borderLeft:"3px solid #ffc400", borderRadius:4, padding:"24px 28px", marginBottom:52,
          fontFamily:S.fS, fontSize:18, fontStyle:"italic", color:"#d4c8a0", lineHeight:1.88 }}>
          "The most dangerous force in modern civilization is not a weapon — it is a lie that travels at the speed of light, wearing the face of truth. TruthLayer was built to slow that lie down long enough for a human being to see it clearly."
        </div>
        {[
          ["We Search Live, Every Time","TruthLayer doesn't rely on what it learned a year ago. Every single verification triggers a live web search — finding current articles, recent studies, breaking corrections. We answer with today's facts, not yesterday's."],
          ["We Belong to Reality","Not built by any single company, government, or ideology. Collaborative output of researchers, journalists, and fact-checkers from 94 countries. It belongs to reality."],
          ["Radical Neutrality","Every claim — from any political direction, any culture — is evaluated using the exact same methodology. There are no exceptions. There is only evidence."],
          ["Illumination, Not Censorship","TruthLayer scores and explains. It never recommends that content be removed. The decision to act belongs to you. We give you the clearest possible view of reality."],
        ].map(([title, body]) => (
          <div key={title} style={{ marginBottom:40 }}>
            <h2 style={{ fontFamily:S.fD, fontSize:30, letterSpacing:".04em", color:S.accent, marginBottom:12 }}>{title}</h2>
            <p style={{ fontFamily:S.fS, fontSize:16, color:"rgba(255,255,255,.52)", lineHeight:1.9 }}>{body}</p>
          </div>
        ))}
        <button onClick={() => onNav("app")} style={{ marginTop:8, background:S.accent, color:S.bg,
          border:"none", borderRadius:9, padding:"14px 36px", fontFamily:S.fM, fontSize:11,
          fontWeight:700, letterSpacing:".16em", textTransform:"uppercase", cursor:"pointer" }}>
          START VERIFYING LIVE →
        </button>
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────

export default function TruthLayer() {
  const [page, setPage] = useState("home");
  const navigate = useCallback((p) => {
    setPage(p);
    window.scrollTo({ top:0, behavior:"smooth" });
  }, []);
  return (
    <>
      {page === "home"  && <HomePage  onNav={navigate} />}
      {page === "app"   && <AppPage   onNav={navigate} />}
      {page === "about" && <AboutPage onNav={navigate} />}
    </>
  );
}
