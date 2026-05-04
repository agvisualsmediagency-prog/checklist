import { useState, useEffect, useCallback, useMemo, useRef } from "react";

/* ═══════════════════════════════════════════════════════════════════
   CONSTANTS & DATA
   ═══════════════════════════════════════════════════════════════════ */
const FREQ = ["daily", "weekly", "biweekly"];
const FREQ_LABEL = { daily: "Daily", weekly: "Weekly", biweekly: "Biweekly" };
const FREQ_COLOR = { daily: "#f97316", weekly: "#3b82f6", biweekly: "#a78bfa" };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const getWeekNum = (ds) => {
  const d = new Date(ds+"T00:00:00");
  const jan1 = new Date(d.getFullYear(),0,1);
  return Math.ceil(((d - jan1)/86400000 + jan1.getDay()+1)/7);
};
const getWeekKey = (ds) => {
  const d = new Date(ds+"T00:00:00");
  return `${d.getFullYear()}-W${String(getWeekNum(ds)).padStart(2,"0")}`;
};
const getBiweekKey = (ds) => {
  const wn = getWeekNum(ds);
  const y = new Date(ds+"T00:00:00").getFullYear();
  return `${y}-BW${String(Math.ceil(wn/2)).padStart(2,"0")}`;
};
const getPeriodKey = (freq, ds) => {
  if (freq === "daily") return ds;
  if (freq === "weekly") return getWeekKey(ds);
  return getBiweekKey(ds);
};
const getDaysInMonth = (y,m) => new Date(y,m+1,0).getDate();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

/* ── Consolidated tasks from Notion ─────────────────────────────── */
const INIT_TASKS = [
  // ═══ DAILY — Andres ═══
  { id:"d1", name:"Convert leads Esteban brings in — sales calls/messages", owner:["Andres"], frequency:"daily" },
  { id:"d2", name:"Check Meta ads + note performance", owner:["Andres"], frequency:"daily" },
  { id:"d3", name:"Building block (1hr deep work on growth)", owner:["Andres"], frequency:"daily" },
  // ═══ DAILY — Esteban ═══
  { id:"d4", name:"Check Projects Dashboard — deadlines, edits, upcoming shoots, assign jobs, communicate with clients", owner:["Esteban"], frequency:"daily" },
  { id:"d5", name:"Social engagement: 20 likes, 15 comments on target accounts", owner:["Esteban"], frequency:"daily" },
  { id:"d6", name:"Confirm tomorrow's shoots — gear, batteries, SD cards ready", owner:["Esteban"], frequency:"daily" },
  { id:"d7", name:"Update project statuses in ARYEO", owner:["Esteban"], frequency:"daily" },
  { id:"d8", name:"Send 15 targeted DMs (value-based offer — drone, 3D floor plan, no discounts)", owner:["Esteban"], frequency:"daily" },
  { id:"d9", name:"Respond to outreach replies → hand warm leads to Andres", owner:["Esteban"], frequency:"daily" },
  { id:"d10", name:"Capture 1 raw content piece on shoots (BTS) → upload to drive", owner:["Esteban"], frequency:"daily" },
  { id:"d11", name:"Pull 10 expired listings from MLS → DM or email agent with portfolio sample", owner:["Esteban"], frequency:"daily" },
  { id:"d12", name:"Search IG for 5 Atlanta builders/contractors → DM with personalized audit pitch", owner:["Esteban"], frequency:"daily" },
  { id:"d13", name:"Search Google Maps for 5 local businesses with bad photos → add to prospect list & outreach", owner:["Esteban"], frequency:"daily" },
  // ═══ WEEKLY — Andres (Saturdays) ═══
  { id:"w1", name:"Review what performed this week — saves, shares, DMs generated → double down", owner:["Andres"], frequency:"weekly" },
  { id:"w2", name:"Plan next week's IG content with sales objective (hooks, CTAs, formats)", owner:["Andres"], frequency:"weekly" },
  { id:"w3", name:"Pick 1–2 pieces to boost with ads", owner:["Andres"], frequency:"weekly" },
  { id:"w4", name:"Run and optimize Meta ads for the week", owner:["Andres"], frequency:"weekly" },
  { id:"w5", name:"Identify what brought clients this week → double down", owner:["Andres"], frequency:"weekly" },
  { id:"w6", name:"Review KPIs: leads, bookings, revenue, AOV, recurring client rate", owner:["Andres"], frequency:"weekly" },
  { id:"w7", name:"Decide next week's ONE priority", owner:["Andres"], frequency:"weekly" },
  { id:"w8", name:"Follow up with past leads/clients (value-based)", owner:["Andres"], frequency:"weekly" },
  // ═══ WEEKLY — Shared ═══
  { id:"w9", name:"Schedule ALL content for the week — posts, stories, reels, photos, videos", owner:["Andres","Esteban"], frequency:"weekly" },
  { id:"w10", name:"Upload new BTS content to the Marketing / AV Visuals folder", owner:["Andres","Esteban"], frequency:"weekly" },
  { id:"w11", name:"Check all prospects are fulfilled and leads as well", owner:["Esteban","Andres"], frequency:"weekly" },
  // ═══ WEEKLY — Esteban ═══
  { id:"w12", name:"Update lead tracker + conversion stages", owner:["Esteban"], frequency:"weekly" },
  { id:"w13", name:"Send AG Partners onboarding to new customers and retainers", owner:["Esteban"], frequency:"weekly" },
  { id:"w14", name:"Update finance tracker", owner:["Esteban"], frequency:"weekly" },
  { id:"w15", name:"Send referral reminder to current + past clients", owner:["Esteban"], frequency:"weekly" },
  { id:"w16", name:"Ensure SOPs followed + quality control on deliverables", owner:["Esteban"], frequency:"weekly" },
  { id:"w17", name:"Clean SD cards, organize hard drive, back up footage", owner:["Esteban"], frequency:"weekly" },
  { id:"w18", name:"Archive projects older than 30 days", owner:["Esteban"], frequency:"weekly" },
  { id:"w19", name:"Assign shooter for every project, log in ARYEO", owner:["Esteban"], frequency:"weekly" },
  { id:"w20", name:"Follow 50 new accounts / unfollow 50 inactive (batched)", owner:["Esteban"], frequency:"weekly" },
  { id:"w21", name:"Send 10 collab DMs", owner:["Esteban"], frequency:"weekly" },
  { id:"w22", name:"Send follow-ups to all messages non-responded", owner:["Esteban"], frequency:"weekly" },
  // ═══ BIWEEKLY ═══
  { id:"b1", name:"Full content creation day — batch shoot educational videos, BTS, agent tips, drone. For 2 weeks", owner:["Andres"], frequency:"biweekly" },
  { id:"b2", name:"Plan next 2 weeks of posts (feeds, reels, stories, collabs)", owner:["Andres"], frequency:"biweekly" },
  { id:"b3", name:"Review conversion funnels + adjust systems", owner:["Andres","Esteban"], frequency:"biweekly" },
  { id:"b4", name:"Innovate — new ideas to implement in offer", owner:["Esteban","Andres"], frequency:"biweekly" },
  { id:"b5", name:"Attend 1 networking event", owner:["Esteban","Andres"], frequency:"biweekly" },
  { id:"b6", name:"Run payroll", owner:["Esteban"], frequency:"biweekly" },
  { id:"b7", name:"Feedback with project manager", owner:["Andres","Esteban"], frequency:"biweekly" },
];
const INIT_PEOPLE = ["Andres","Esteban"];

/* ── Storage ────────────────────────────────────────────────────── */
const SK = { tasks:"av-ops-tasks-v3", comp:"av-ops-comp-v3", people:"av-ops-ppl-v3" };
const load = async () => {
  try {
    const [t,c,p] = await Promise.all([
      window.storage.get(SK.tasks), window.storage.get(SK.comp), window.storage.get(SK.people)
    ]);
    return {
      tasks: t ? JSON.parse(t.value) : INIT_TASKS,
      comp: c ? JSON.parse(c.value) : {},
      people: p ? JSON.parse(p.value) : INIT_PEOPLE
    };
  } catch { return { tasks:INIT_TASKS, comp:{}, people:INIT_PEOPLE }; }
};
const save = async (k,v) => { try { await window.storage.set(k,JSON.stringify(v)); } catch(e) { console.error(e); } };

/* ═══════════════════════════════════════════════════════════════════
   COMPONENTS
   ═══════════════════════════════════════════════════════════════════ */

/* ── Progress Ring ──────────────────────────────────────────────── */
const Ring = ({ pct, size=80, sw=6, color="#f97316", children }) => {
  const r = (size-sw)/2, c = 2*Math.PI*r, off = c - (pct/100)*c;
  return (
    <div style={{ position:"relative", width:size, height:size }}>
      <svg width={size} height={size} style={{ transform:"rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={sw}
          strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
          style={{ transition:"stroke-dashoffset 0.5s cubic-bezier(.4,0,.2,1)" }}/>
      </svg>
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column",
        alignItems:"center", justifyContent:"center" }}>{children}</div>
    </div>
  );
};

/* ── Heatmap ────────────────────────────────────────────────────── */
const Heatmap = ({ comp, tasks, monthOffset=0 }) => {
  const now = new Date();
  const year = new Date(now.getFullYear(), now.getMonth()+monthOffset, 1).getFullYear();
  const month = new Date(now.getFullYear(), now.getMonth()+monthOffset, 1).getMonth();
  const dim = getDaysInMonth(year,month);
  const fd = new Date(year,month,1).getDay();
  const mn = new Date(year,month).toLocaleString("default",{month:"short"}).toUpperCase();
  const dailyT = tasks.filter(t=>t.frequency==="daily");
  const cells = [];
  for (let i=0;i<fd;i++) cells.push(<div key={`e${i}`} style={{width:22,height:22}}/>);
  const todayStr = today();
  for (let d=1;d<=dim;d++){
    const ds = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    const isToday = ds===todayStr;
    const isFuture = new Date(ds+"T00:00:00") > new Date() && !isToday;
    let done=0;
    dailyT.forEach(t=>{ t.owner.forEach(o=>{ if(comp[`${t.id}::${o}::${ds}`]) done++; }); });
    const total = dailyT.reduce((s,t)=>s+t.owner.length,0);
    const pct = total>0 ? done/total : 0;
    const bg = isFuture ? "rgba(255,255,255,0.02)"
      : pct===0 ? "rgba(255,255,255,0.04)"
      : `rgba(249,115,22,${0.15+pct*0.85})`;
    cells.push(
      <div key={d} title={`${ds}: ${Math.round(pct*100)}%`} style={{
        width:22, height:22, borderRadius:4, background:bg,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:9, color:isToday?"#fff":pct>0.5?"#fff":"#555",
        fontWeight:isToday?800:500,
        border:isToday?"1.5px solid #f97316":"1px solid rgba(255,255,255,0.03)",
        transition:"all 0.2s"
      }}>{d}</div>
    );
  }
  return (
    <div>
      <div style={{fontSize:11,fontWeight:700,color:"#888",marginBottom:6,letterSpacing:1.5}}>{mn} {year}</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,22px)",gap:2}}>
        {["S","M","T","W","T","F","S"].map((x,i)=>(
          <div key={i} style={{width:22,textAlign:"center",fontSize:8,color:"#444",fontWeight:700}}>{x}</div>
        ))}
        {cells}
      </div>
    </div>
  );
};

/* ── Streak ──────────────────────────────────────────────────────── */
const getStreak = (comp, tasks) => {
  const dailyT = tasks.filter(t=>t.frequency==="daily");
  if(!dailyT.length) return 0;
  let streak=0;
  const d = new Date();
  // Check today first
  const todayStr = today();
  let allToday = true;
  for(const t of dailyT){ for(const o of t.owner){ if(!comp[`${t.id}::${o}::${todayStr}`]){allToday=false;break;} } if(!allToday)break; }
  if(allToday) streak++;
  // Check backwards
  d.setDate(d.getDate()-1);
  for(let i=0;i<365;i++){
    const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    let allDone=true;
    for(const t of dailyT){ for(const o of t.owner){ if(!comp[`${t.id}::${o}::${ds}`]){allDone=false;break;} } if(!allDone)break; }
    if(!allDone) break;
    streak++;
    d.setDate(d.getDate()-1);
  }
  return streak;
};

/* ── Owner badge ─────────────────────────────────────────────────── */
const OwnerBadge = ({name, small}) => {
  const isA = name==="Andres";
  return (
    <span style={{
      display:"inline-block", padding:small?"1px 6px":"2px 8px",
      borderRadius:20, fontSize:small?9:10, fontWeight:700, letterSpacing:0.5,
      background:isA?"rgba(249,115,22,0.15)":"rgba(59,130,246,0.15)",
      color:isA?"#f97316":"#3b82f6",
      border:`1px solid ${isA?"rgba(249,115,22,0.25)":"rgba(59,130,246,0.25)"}`,
    }}>{name}</span>
  );
};

/* ═══════════════════════════════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════════════════════════════ */
export default function App() {
  const [tasks, setTasks] = useState(INIT_TASKS);
  const [comp, setComp] = useState({});
  const [people, setPeople] = useState(INIT_PEOPLE);
  const [tab, setTab] = useState("today");
  const [filterPerson, setFilterPerson] = useState("All");
  const [filterFreq, setFilterFreq] = useState("All");
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editOwner, setEditOwner] = useState([]);
  const [editFreq, setEditFreq] = useState("daily");
  const [showAdd, setShowAdd] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [yearView, setYearView] = useState(false);

  useEffect(()=>{
    load().then(({tasks:t,comp:c,people:p})=>{
      setTasks(t);setComp(c);setPeople(p);setLoaded(true);
    });
  },[]);

  const sT = useCallback((t)=>{setTasks(t);save(SK.tasks,t);},[]);
  const sC = useCallback((c)=>{setComp(c);save(SK.comp,c);},[]);

  const toggle = useCallback((taskId,owner)=>{
    const task = tasks.find(t=>t.id===taskId);
    if(!task) return;
    const pk = getPeriodKey(task.frequency, today());
    const key = `${taskId}::${owner}::${pk}`;
    const next = {...comp};
    if(next[key]) delete next[key]; else next[key] = Date.now();
    sC(next);
  },[tasks,comp,sC]);

  const isDone = useCallback((taskId,owner,freq)=>{
    const pk = getPeriodKey(freq, today());
    return !!comp[`${taskId}::${owner}::${pk}`];
  },[comp]);

  /* ── Progress calcs ──────────────────────────────────────────── */
  const calcPct = useCallback((freq, person="All")=>{
    const ds = today();
    const pk = getPeriodKey(freq, ds);
    let total=0, done=0;
    tasks.filter(t=>t.frequency===freq).forEach(t=>{
      t.owner.forEach(o=>{
        if(person!=="All" && o!==person) return;
        total++;
        if(comp[`${t.id}::${o}::${pk}`]) done++;
      });
    });
    return total>0?(done/total)*100:0;
  },[tasks,comp]);

  const overallPct = useMemo(()=>{
    const ds = today();
    let total=0,done=0;
    tasks.forEach(t=>{
      const pk = getPeriodKey(t.frequency,ds);
      t.owner.forEach(o=>{ total++; if(comp[`${t.id}::${o}::${pk}`]) done++; });
    });
    return total>0?(done/total)*100:0;
  },[tasks,comp]);

  const personPct = useCallback((person)=>{
    const ds = today();
    let total=0,done=0;
    tasks.forEach(t=>{
      if(!t.owner.includes(person)) return;
      const pk = getPeriodKey(t.frequency,ds);
      total++;
      if(comp[`${t.id}::${person}::${pk}`]) done++;
    });
    return total>0?(done/total)*100:0;
  },[tasks,comp]);

  const streak = useMemo(()=>getStreak(comp,tasks),[comp,tasks]);

  /* ── Filtered ────────────────────────────────────────────────── */
  const filtered = useMemo(()=>{
    return tasks.filter(t=>
      (filterFreq==="All"||t.frequency===filterFreq) &&
      (filterPerson==="All"||t.owner.includes(filterPerson))
    );
  },[tasks,filterFreq,filterPerson]);

  /* ── Edit handlers ───────────────────────────────────────────── */
  const startEdit = (t)=>{ setEditId(t.id); setEditName(t.name); setEditOwner([...t.owner]); setEditFreq(t.frequency); };
  const saveEdit = ()=>{
    if(!editName.trim()) return;
    sT(tasks.map(t=>t.id===editId?{...t,name:editName.trim(),owner:editOwner,frequency:editFreq}:t));
    setEditId(null);
  };
  const deleteTask = (id)=>{ sT(tasks.filter(t=>t.id!==id)); };
  const addTask = ()=>{
    if(!editName.trim()||!editOwner.length) return;
    sT([...tasks,{id:uid(),name:editName.trim(),owner:editOwner,frequency:editFreq}]);
    setEditName(""); setEditOwner([]); setEditFreq("daily"); setShowAdd(false);
  };
  const toggleOwnerEdit = (name)=>{
    setEditOwner(prev=>prev.includes(name)?prev.filter(n=>n!==name):[...prev,name]);
  };

  if(!loaded) return (
    <div style={{minHeight:"100vh",background:"#08090c",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{color:"#f97316",fontSize:16,fontFamily:"'Outfit',sans-serif"}}>Loading...</div>
    </div>
  );

  const tabStyle = (active) => ({
    padding:"7px 14px", fontSize:10, fontWeight:700, letterSpacing:1.5,
    background:active?"rgba(249,115,22,0.1)":"transparent",
    color:active?"#f97316":"#4a4a4a", border:"none", cursor:"pointer",
    borderBottom:active?"2px solid #f97316":"2px solid transparent",
    borderRadius:"4px 4px 0 0", transition:"all 0.2s", fontFamily:"inherit",
  });

  const filterBtn = (active, color="#f97316") => ({
    padding:"4px 10px", fontSize:9, fontWeight:700, letterSpacing:1,
    background:active?`${color}18`:"rgba(255,255,255,0.03)",
    color:active?color:"#555", border:`1px solid ${active?color+"33":"rgba(255,255,255,0.06)"}`,
    borderRadius:20, cursor:"pointer", transition:"all 0.15s", fontFamily:"inherit",
  });

  return (
    <div style={{
      minHeight:"100vh", background:"#08090c", color:"#d4d4d4",
      fontFamily:"'Outfit',sans-serif", paddingBottom:40,
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@700&display=swap" rel="stylesheet"/>
      <style>{`
        * { box-sizing:border-box; }
        ::-webkit-scrollbar { width:5px; }
        ::-webkit-scrollbar-track { background:transparent; }
        ::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.08); border-radius:10px; }
        @keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        .card { animation: fadeIn 0.3s ease both; }
        .task-row:hover { background:rgba(255,255,255,0.02) !important; }
        .check-btn { transition: all 0.15s ease !important; }
        .check-btn:hover { transform: scale(1.15); }
        input, select { font-family:'Outfit',sans-serif; }
      `}</style>

      {/* ═══ HEADER ═══════════════════════════════════════════════ */}
      <div style={{
        background:"linear-gradient(180deg, #0d0f14 0%, #08090c 100%)",
        borderBottom:"1px solid rgba(249,115,22,0.1)", padding:"16px 20px 0",
      }}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10,maxWidth:960,margin:"0 auto"}}>
          <div>
            <h1 style={{
              margin:0, fontSize:20, fontFamily:"'JetBrains Mono',monospace", fontWeight:700,
              color:"#f97316", letterSpacing:-0.5,
            }}>AV OPS</h1>
            <p style={{margin:"1px 0 0",fontSize:9,color:"#444",letterSpacing:2.5,fontWeight:600}}>
              ACCOUNTABILITY DASHBOARD
            </p>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:20}}>
            {INIT_PEOPLE.map(p=>(
              <div key={p} style={{textAlign:"center"}}>
                <Ring pct={personPct(p)} size={48} sw={3.5} color={p==="Andres"?"#f97316":"#3b82f6"}>
                  <span style={{fontSize:10,fontWeight:800,color:p==="Andres"?"#f97316":"#3b82f6"}}>{Math.round(personPct(p))}</span>
                </Ring>
                <div style={{fontSize:8,color:"#555",fontWeight:700,marginTop:2,letterSpacing:1}}>{p.toUpperCase()}</div>
              </div>
            ))}
            <div style={{textAlign:"center",paddingLeft:8,borderLeft:"1px solid rgba(255,255,255,0.06)"}}>
              <div style={{fontSize:24,fontWeight:900,color:streak>0?"#f97316":"#333",fontFamily:"'JetBrains Mono',monospace",lineHeight:1}}>
                {streak}
              </div>
              <div style={{fontSize:7,color:"#555",letterSpacing:2,fontWeight:700}}>STREAK</div>
            </div>
          </div>
        </div>
        <div style={{display:"flex",gap:2,marginTop:14,maxWidth:960,margin:"14px auto 0"}}>
          {[{k:"today",l:"TODAY"},{k:"dashboard",l:"PROGRESS"},{k:"manage",l:"MANAGE"}].map(t=>(
            <button key={t.k} onClick={()=>setTab(t.k)} style={tabStyle(tab===t.k)}>{t.l}</button>
          ))}
        </div>
      </div>

      <div style={{padding:"16px 20px",maxWidth:960,margin:"0 auto"}}>

        {/* ═══ TODAY TAB ═══════════════════════════════════════════ */}
        {tab==="today" && (
          <div className="card">
            {/* Filters */}
            <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
              <button onClick={()=>setFilterPerson("All")} style={filterBtn(filterPerson==="All")}>ALL</button>
              {people.map(p=><button key={p} onClick={()=>setFilterPerson(p)} style={filterBtn(filterPerson===p, p==="Andres"?"#f97316":"#3b82f6")}>{p.toUpperCase()}</button>)}
              <div style={{width:1,background:"rgba(255,255,255,0.06)",margin:"0 4px"}}/>
              <button onClick={()=>setFilterFreq("All")} style={filterBtn(filterFreq==="All","#888")}>ALL FREQ</button>
              {FREQ.map(f=><button key={f} onClick={()=>setFilterFreq(f)} style={filterBtn(filterFreq===f,FREQ_COLOR[f])}>{FREQ_LABEL[f].toUpperCase()}</button>)}
            </div>

            {/* Task groups by frequency */}
            {FREQ.filter(f=>filterFreq==="All"||filterFreq===f).map(freq=>{
              const freqTasks = filtered.filter(t=>t.frequency===freq);
              if(!freqTasks.length) return null;
              const todayStr = today();
              const pk = getPeriodKey(freq, todayStr);
              let total=0,done=0;
              freqTasks.forEach(t=>t.owner.forEach(o=>{
                if(filterPerson!=="All"&&o!==filterPerson)return;
                total++; if(comp[`${t.id}::${o}::${pk}`])done++;
              }));

              return (
                <div key={freq} style={{marginBottom:20}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <div style={{width:3,height:16,borderRadius:2,background:FREQ_COLOR[freq]}}/>
                      <span style={{fontSize:11,fontWeight:800,color:FREQ_COLOR[freq],letterSpacing:1.5}}>
                        {FREQ_LABEL[freq].toUpperCase()}
                      </span>
                      <span style={{fontSize:10,color:"#444"}}>({freqTasks.length} tasks)</span>
                    </div>
                    <span style={{fontSize:11,fontWeight:700,color:done===total&&total>0?"#22c55e":"#555"}}>
                      {done}/{total}
                    </span>
                  </div>

                  <div style={{
                    background:"rgba(255,255,255,0.015)", borderRadius:10,
                    border:"1px solid rgba(255,255,255,0.04)", overflow:"hidden",
                  }}>
                    {freqTasks.map((task,i)=>{
                      const owners = filterPerson==="All"?task.owner:task.owner.filter(o=>o===filterPerson);
                      return (
                        <div key={task.id} className="task-row" style={{
                          padding:"10px 14px", borderBottom:i<freqTasks.length-1?"1px solid rgba(255,255,255,0.03)":"none",
                          display:"flex", alignItems:"center", gap:10, transition:"background 0.15s",
                        }}>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{fontSize:12,fontWeight:500,color:"#bbb",lineHeight:1.4,
                              overflow:"hidden",textOverflow:"ellipsis",
                              display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"
                            }}>{task.name}</div>
                          </div>
                          <div style={{display:"flex",gap:6,alignItems:"center",flexShrink:0}}>
                            {owners.map(owner=>{
                              const done = isDone(task.id,owner,task.frequency);
                              const isA = owner==="Andres";
                              const col = isA?"#f97316":"#3b82f6";
                              return (
                                <button key={owner} className="check-btn" onClick={()=>toggle(task.id,owner)} style={{
                                  display:"flex",alignItems:"center",gap:4,
                                  padding:"4px 10px", borderRadius:20, cursor:"pointer",
                                  background:done?`${col}22`:"rgba(255,255,255,0.03)",
                                  border:`1.5px solid ${done?col:"rgba(255,255,255,0.08)"}`,
                                  color:done?col:"#555", fontSize:9, fontWeight:700, letterSpacing:0.5,
                                  fontFamily:"inherit",
                                }}>
                                  <div style={{
                                    width:14,height:14,borderRadius:4,
                                    background:done?col:"transparent",
                                    border:done?"none":"1.5px solid rgba(255,255,255,0.15)",
                                    display:"flex",alignItems:"center",justifyContent:"center",
                                  }}>
                                    {done && <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>}
                                  </div>
                                  {owner}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ═══ DASHBOARD / PROGRESS TAB ════════════════════════════ */}
        {tab==="dashboard" && (
          <div className="card">
            {/* Top stats */}
            <div style={{
              display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(120px, 1fr))",
              gap:12, marginBottom:24,
            }}>
              {/* Overall */}
              <div style={{
                background:"rgba(255,255,255,0.02)", borderRadius:12,
                border:"1px solid rgba(249,115,22,0.1)", padding:16,
                display:"flex",flexDirection:"column",alignItems:"center",gap:6,
              }}>
                <Ring pct={overallPct} size={72} sw={5} color="#f97316">
                  <span style={{fontSize:16,fontWeight:900,color:"#f97316"}}>{Math.round(overallPct)}</span>
                  <span style={{fontSize:6,color:"#666",fontWeight:700,letterSpacing:1}}>%</span>
                </Ring>
                <span style={{fontSize:9,fontWeight:700,color:"#666",letterSpacing:1.5}}>OVERALL</span>
              </div>
              {/* Per frequency */}
              {FREQ.map(f=>(
                <div key={f} style={{
                  background:"rgba(255,255,255,0.02)", borderRadius:12,
                  border:`1px solid ${FREQ_COLOR[f]}15`, padding:16,
                  display:"flex",flexDirection:"column",alignItems:"center",gap:6,
                }}>
                  <Ring pct={calcPct(f)} size={72} sw={5} color={FREQ_COLOR[f]}>
                    <span style={{fontSize:16,fontWeight:900,color:FREQ_COLOR[f]}}>{Math.round(calcPct(f))}</span>
                    <span style={{fontSize:6,color:"#666",fontWeight:700,letterSpacing:1}}>%</span>
                  </Ring>
                  <span style={{fontSize:9,fontWeight:700,color:"#666",letterSpacing:1.5}}>{FREQ_LABEL[f].toUpperCase()}</span>
                </div>
              ))}
            </div>

            {/* Person breakdown */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:24}}>
              {people.map(p=>{
                const col = p==="Andres"?"#f97316":"#3b82f6";
                const myTasks = tasks.filter(t=>t.owner.includes(p));
                const ds = today();
                let total=0,done=0;
                myTasks.forEach(t=>{ const pk=getPeriodKey(t.frequency,ds); total++; if(comp[`${t.id}::${p}::${pk}`])done++; });
                return (
                  <div key={p} style={{
                    background:`linear-gradient(135deg, ${col}08, rgba(255,255,255,0.01))`,
                    borderRadius:12, border:`1px solid ${col}18`, padding:16,
                  }}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                      <span style={{fontSize:13,fontWeight:800,color:col,letterSpacing:0.5}}>{p}</span>
                      <span style={{fontSize:22,fontWeight:900,color:col,fontFamily:"'JetBrains Mono',monospace"}}>
                        {Math.round(personPct(p))}%
                      </span>
                    </div>
                    <div style={{height:4,background:"rgba(255,255,255,0.05)",borderRadius:2,overflow:"hidden",marginBottom:8}}>
                      <div style={{height:"100%",width:`${personPct(p)}%`,background:col,borderRadius:2,transition:"width 0.4s ease"}}/>
                    </div>
                    <div style={{fontSize:10,color:"#555"}}>{done} of {total} tasks complete</div>
                    <div style={{display:"flex",gap:8,marginTop:8}}>
                      {FREQ.map(f=>{
                        const pct = calcPct(f,p);
                        return (
                          <div key={f} style={{flex:1,textAlign:"center"}}>
                            <div style={{fontSize:14,fontWeight:800,color:pct>0?col:"#333",fontFamily:"'JetBrains Mono',monospace"}}>{Math.round(pct)}%</div>
                            <div style={{fontSize:7,color:"#444",fontWeight:700,letterSpacing:0.8}}>{FREQ_LABEL[f].slice(0,3).toUpperCase()}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Calendar Heatmap */}
            <div style={{
              background:"rgba(255,255,255,0.02)", borderRadius:12,
              border:"1px solid rgba(255,255,255,0.04)", padding:16,
            }}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
                <span style={{fontSize:11,fontWeight:700,color:"#888",letterSpacing:1.5}}>DAILY COMPLETION HEATMAP</span>
                <button onClick={()=>setYearView(!yearView)} style={{
                  background:"rgba(249,115,22,0.08)",border:"1px solid rgba(249,115,22,0.2)",
                  color:"#f97316",fontSize:9,fontWeight:700,padding:"3px 10px",borderRadius:12,
                  cursor:"pointer",fontFamily:"inherit",letterSpacing:0.5,
                }}>{yearView?"THIS MONTH":"YEAR VIEW"}</button>
              </div>
              {yearView ? (
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(190px,1fr))",gap:16}}>
                  {Array.from({length:12},(_, i)=>{
                    const offset = i - new Date().getMonth();
                    return <Heatmap key={i} comp={comp} tasks={tasks} monthOffset={offset}/>;
                  })}
                </div>
              ) : (
                <div style={{display:"flex",gap:20,flexWrap:"wrap"}}>
                  <Heatmap comp={comp} tasks={tasks} monthOffset={0}/>
                  <Heatmap comp={comp} tasks={tasks} monthOffset={-1}/>
                </div>
              )}
              <div style={{display:"flex",alignItems:"center",gap:4,marginTop:12,justifyContent:"flex-end"}}>
                <span style={{fontSize:8,color:"#444"}}>Less</span>
                {[0.04,0.2,0.4,0.65,1].map((op,i)=>(
                  <div key={i} style={{width:10,height:10,borderRadius:2,background:`rgba(249,115,22,${op})`}}/>
                ))}
                <span style={{fontSize:8,color:"#444"}}>More</span>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MANAGE TAB ══════════════════════════════════════════ */}
        {tab==="manage" && (
          <div className="card">
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
              <span style={{fontSize:13,fontWeight:700,color:"#888"}}>All Tasks ({tasks.length})</span>
              <button onClick={()=>{setShowAdd(true);setEditName("");setEditOwner([]);setEditFreq("daily");}} style={{
                display:"flex",alignItems:"center",gap:4, padding:"6px 14px",
                background:"rgba(249,115,22,0.1)", border:"1px solid rgba(249,115,22,0.25)",
                color:"#f97316", fontSize:10, fontWeight:700, borderRadius:8,
                cursor:"pointer", fontFamily:"inherit", letterSpacing:0.5,
              }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                ADD TASK
              </button>
            </div>

            {/* Filters */}
            <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:14}}>
              <button onClick={()=>setFilterFreq("All")} style={filterBtn(filterFreq==="All","#888")}>ALL</button>
              {FREQ.map(f=><button key={f} onClick={()=>setFilterFreq(f)} style={filterBtn(filterFreq===f,FREQ_COLOR[f])}>{FREQ_LABEL[f].toUpperCase()}</button>)}
            </div>

            {/* Add form */}
            {showAdd && (
              <div style={{
                background:"rgba(249,115,22,0.04)", borderRadius:10,
                border:"1px solid rgba(249,115,22,0.15)", padding:14, marginBottom:14,
              }}>
                <div style={{fontSize:10,fontWeight:700,color:"#f97316",marginBottom:8,letterSpacing:1}}>NEW TASK</div>
                <input value={editName} onChange={e=>setEditName(e.target.value)} placeholder="Task name..."
                  style={{
                    width:"100%",padding:"8px 10px",background:"rgba(0,0,0,0.3)",border:"1px solid rgba(255,255,255,0.08)",
                    borderRadius:6,color:"#ddd",fontSize:12,outline:"none",marginBottom:8,
                  }}/>
                <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginBottom:8}}>
                  <span style={{fontSize:9,color:"#666",fontWeight:700}}>OWNER:</span>
                  {people.map(p=>(
                    <button key={p} onClick={()=>toggleOwnerEdit(p)} style={{
                      padding:"3px 10px",borderRadius:12,fontSize:9,fontWeight:700,cursor:"pointer",
                      background:editOwner.includes(p)?(p==="Andres"?"#f9731622":"#3b82f622"):"rgba(255,255,255,0.03)",
                      color:editOwner.includes(p)?(p==="Andres"?"#f97316":"#3b82f6"):"#555",
                      border:`1px solid ${editOwner.includes(p)?(p==="Andres"?"#f9731644":"#3b82f644"):"rgba(255,255,255,0.06)"}`,
                      fontFamily:"inherit",
                    }}>{p}</button>
                  ))}
                  <span style={{fontSize:9,color:"#666",fontWeight:700,marginLeft:8}}>FREQ:</span>
                  {FREQ.map(f=>(
                    <button key={f} onClick={()=>setEditFreq(f)} style={{
                      padding:"3px 10px",borderRadius:12,fontSize:9,fontWeight:700,cursor:"pointer",
                      background:editFreq===f?`${FREQ_COLOR[f]}18`:"rgba(255,255,255,0.03)",
                      color:editFreq===f?FREQ_COLOR[f]:"#555",
                      border:`1px solid ${editFreq===f?FREQ_COLOR[f]+"33":"rgba(255,255,255,0.06)"}`,
                      fontFamily:"inherit",
                    }}>{FREQ_LABEL[f]}</button>
                  ))}
                </div>
                <div style={{display:"flex",gap:6}}>
                  <button onClick={addTask} style={{
                    padding:"6px 16px",background:"#f97316",border:"none",color:"#fff",
                    fontSize:10,fontWeight:700,borderRadius:6,cursor:"pointer",fontFamily:"inherit",
                  }}>SAVE</button>
                  <button onClick={()=>setShowAdd(false)} style={{
                    padding:"6px 16px",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)",
                    color:"#888",fontSize:10,fontWeight:700,borderRadius:6,cursor:"pointer",fontFamily:"inherit",
                  }}>CANCEL</button>
                </div>
              </div>
            )}

            {/* Task list */}
            {FREQ.filter(f=>filterFreq==="All"||filterFreq===f).map(freq=>{
              const freqTasks = tasks.filter(t=>t.frequency===freq);
              if(!freqTasks.length) return null;
              return (
                <div key={freq} style={{marginBottom:18}}>
                  <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6}}>
                    <div style={{width:3,height:12,borderRadius:2,background:FREQ_COLOR[freq]}}/>
                    <span style={{fontSize:10,fontWeight:800,color:FREQ_COLOR[freq],letterSpacing:1.5}}>
                      {FREQ_LABEL[freq].toUpperCase()} — {freqTasks.length}
                    </span>
                  </div>
                  <div style={{
                    background:"rgba(255,255,255,0.015)", borderRadius:10,
                    border:"1px solid rgba(255,255,255,0.04)", overflow:"hidden",
                  }}>
                    {freqTasks.map((task,i)=>(
                      <div key={task.id} style={{
                        padding:editId===task.id?"14px":"9px 14px",
                        borderBottom:i<freqTasks.length-1?"1px solid rgba(255,255,255,0.03)":"none",
                        transition:"all 0.15s",
                      }}>
                        {editId===task.id ? (
                          <div>
                            <input value={editName} onChange={e=>setEditName(e.target.value)}
                              style={{
                                width:"100%",padding:"6px 8px",background:"rgba(0,0,0,0.3)",
                                border:"1px solid rgba(255,255,255,0.1)",borderRadius:5,
                                color:"#ddd",fontSize:11,outline:"none",marginBottom:6,
                              }}/>
                            <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap",marginBottom:6}}>
                              <span style={{fontSize:8,color:"#555",fontWeight:700}}>OWNER:</span>
                              {people.map(p=>(
                                <button key={p} onClick={()=>toggleOwnerEdit(p)} style={{
                                  padding:"2px 8px",borderRadius:10,fontSize:8,fontWeight:700,cursor:"pointer",
                                  background:editOwner.includes(p)?(p==="Andres"?"#f9731622":"#3b82f622"):"transparent",
                                  color:editOwner.includes(p)?(p==="Andres"?"#f97316":"#3b82f6"):"#555",
                                  border:`1px solid ${editOwner.includes(p)?(p==="Andres"?"#f9731633":"#3b82f633"):"rgba(255,255,255,0.06)"}`,
                                  fontFamily:"inherit",
                                }}>{p}</button>
                              ))}
                              <span style={{fontSize:8,color:"#555",fontWeight:700,marginLeft:6}}>FREQ:</span>
                              {FREQ.map(f=>(
                                <button key={f} onClick={()=>setEditFreq(f)} style={{
                                  padding:"2px 8px",borderRadius:10,fontSize:8,fontWeight:700,cursor:"pointer",
                                  background:editFreq===f?`${FREQ_COLOR[f]}15`:"transparent",
                                  color:editFreq===f?FREQ_COLOR[f]:"#555",
                                  border:`1px solid ${editFreq===f?FREQ_COLOR[f]+"33":"rgba(255,255,255,0.06)"}`,
                                  fontFamily:"inherit",
                                }}>{FREQ_LABEL[f]}</button>
                              ))}
                            </div>
                            <div style={{display:"flex",gap:4}}>
                              <button onClick={saveEdit} style={{padding:"4px 12px",background:"#f97316",border:"none",color:"#fff",fontSize:9,fontWeight:700,borderRadius:5,cursor:"pointer",fontFamily:"inherit"}}>SAVE</button>
                              <button onClick={()=>setEditId(null)} style={{padding:"4px 12px",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)",color:"#777",fontSize:9,fontWeight:700,borderRadius:5,cursor:"pointer",fontFamily:"inherit"}}>CANCEL</button>
                            </div>
                          </div>
                        ) : (
                          <div style={{display:"flex",alignItems:"center",gap:8}}>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{fontSize:11,color:"#aaa",fontWeight:400,lineHeight:1.3,
                                overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",
                              }}>{task.name}</div>
                              <div style={{display:"flex",gap:3,marginTop:3}}>
                                {task.owner.map(o=><OwnerBadge key={o} name={o} small/>)}
                              </div>
                            </div>
                            <button onClick={()=>startEdit(task)} style={{
                              width:26,height:26,borderRadius:6,background:"rgba(255,255,255,0.03)",
                              border:"1px solid rgba(255,255,255,0.06)",color:"#555",cursor:"pointer",
                              display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,
                            }}>
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                            </button>
                            <button onClick={()=>deleteTask(task.id)} style={{
                              width:26,height:26,borderRadius:6,background:"rgba(239,68,68,0.06)",
                              border:"1px solid rgba(239,68,68,0.12)",color:"#ef4444",cursor:"pointer",
                              display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,
                            }}>
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Reset button */}
            <div style={{marginTop:20,paddingTop:16,borderTop:"1px solid rgba(255,255,255,0.04)"}}>
              <button onClick={()=>{
                if(confirm("Reset all tasks to defaults? This will clear your completion history too.")){
                  sT(INIT_TASKS); sC({}); 
                }
              }} style={{
                padding:"6px 16px",background:"rgba(239,68,68,0.06)",
                border:"1px solid rgba(239,68,68,0.15)",color:"#ef4444",
                fontSize:9,fontWeight:700,borderRadius:6,cursor:"pointer",
                fontFamily:"inherit",letterSpacing:0.5,
              }}>RESET TO DEFAULTS</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
