import { useState, useEffect, useRef, useCallback } from "react";

// ========== CONSTANTS ==========
const SUBJECTS = ["英語", "国語", "数学", "理科", "社会", "指定なし"];
const SUBJECT_COLORS = {
  "英語": "#4FC3F7",
  "国語": "#F48FB1",
  "数学": "#A5D6A7",
  "理科": "#FFE082",
  "社会": "#CE93D8",
  "指定なし": "#90A4AE",
};

const LEVEL_THRESHOLDS = [0,1,5,10,15,20,25,30,40,50]; // minutes to reach lvl 2-10
// lvl 10+ = 60min per level

function minutesToNextLevel(level) {
  if (level < 1) return 1;
  if (level < 10) return LEVEL_THRESHOLDS[level];
  return 60;
}

function totalMinutesForLevel(level) {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 1; l < level; l++) {
    total += minutesToNextLevel(l);
  }
  return total;
}

function levelFromMinutes(totalMins) {
  let level = 1;
  let remaining = totalMins;
  while (level < 5000) {
    const needed = minutesToNextLevel(level);
    if (remaining < needed) break;
    remaining -= needed;
    level++;
  }
  return { level: Math.min(level, 5000), remaining };
}

// Backgrounds (unlock by level)
function getBgUnlockLevels() {
  const levels = [];
  for (let l = 5; l <= 100; l += 5) levels.push(l);
  for (let l = 120; l <= 1000; l += 20) levels.push(l);
  for (let l = 1100; l <= 5000; l += 100) levels.push(l);
  return levels;
}

const BG_UNLOCK_LEVELS = getBgUnlockLevels();

const BACKGROUNDS = [
  { id: 0, name: "デフォルト", style: { background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)" } },
  { id: 1, name: "夜明け", style: { background: "linear-gradient(135deg, #1a1a2e, #16213e, #0f3460)" } },
  { id: 2, name: "オーロラ", style: { background: "linear-gradient(135deg, #0d1117, #1a3a2e, #0d2137)" } },
  { id: 3, name: "炎", style: { background: "linear-gradient(135deg, #1a0000, #3d0000, #800000)" } },
  { id: 4, name: "海深", style: { background: "linear-gradient(135deg, #000428, #004e92)" } },
  { id: 5, name: "宇宙", style: { background: "linear-gradient(135deg, #000000, #0a0a2e, #1a0033)" } },
  { id: 6, name: "翠玉", style: { background: "linear-gradient(135deg, #000000, #003300, #006600)" } },
  { id: 7, name: "桜雲", style: { background: "linear-gradient(135deg, #1a0011, #3d0033, #660044)" } },
  { id: 8, name: "黄金", style: { background: "linear-gradient(135deg, #1a1100, #3d2b00, #806000)" } },
  { id: 9, name: "氷結", style: { background: "linear-gradient(135deg, #001a33, #003366, #004d99)" } },
  { id: 10, name: "溶岩", style: { background: "linear-gradient(135deg, #1a0000, #4d0000, #990000, #cc3300)" } },
  { id: 11, name: "銀河", style: { background: "linear-gradient(135deg, #000000, #1a0033, #330066, #000033)" } },
  { id: 12, name: "深紅", style: { background: "linear-gradient(135deg, #1a0011, #4d0033, #800055)" } },
  { id: 13, name: "蒼天", style: { background: "linear-gradient(135deg, #000d1a, #001433, #002266)" } },
  { id: 14, name: "雷光", style: { background: "linear-gradient(135deg, #0a0a0a, #1a1a00, #333300, #666600)" } },
  { id: 15, name: "聖域", style: { background: "linear-gradient(135deg, #0d0d1a, #1a1a33, #262666, #3333aa)" } },
  { id: 16, name: "魔界", style: { background: "linear-gradient(135deg, #0d0000, #1a0033, #330044, #4d0055)" } },
  { id: 17, name: "太陽神", style: { background: "linear-gradient(135deg, #1a0e00, #4d2b00, #994400, #cc6600)" } },
  { id: 18, name: "永遠の夜", style: { background: "linear-gradient(135deg, #000000, #050510, #0a0a20, #000000)" } },
  { id: 19, name: "龍脈", style: { background: "linear-gradient(135deg, #001a00, #003300, #006600, #009900)" } },
];

// Fill up to 200 backgrounds
for (let i = BACKGROUNDS.length; i < BG_UNLOCK_LEVELS.length + 1; i++) {
  const hue = (i * 37) % 360;
  BACKGROUNDS.push({
    id: i,
    name: `背景 ${i + 1}`,
    style: { background: `linear-gradient(135deg, hsl(${hue},80%,5%), hsl(${(hue+60)%360},80%,15%), hsl(${(hue+120)%360},80%,8%))` }
  });
}

function getTitlesForLevel(level) {
  const titles = [];
  for (let l = 20; l <= level; l += 20) {
    titles.push(getTitleName(l));
  }
  return titles;
}

function getTitleName(level) {
  const list = [
    "新米学習者","知識の芽","勤勉な探求者","学びの炎","銀の書生",
    "金の書生","白銀の学者","黄金の学者","翠玉の賢者","蒼天の賢者",
    "炎の哲人","氷の哲人","雷の哲人","風の哲人","大地の哲人",
    "星の賢人","月の賢人","太陽の賢人","宇宙の知者","永遠の学神",
  ];
  const idx = Math.floor((level / 20) - 1);
  if (idx < list.length) return list[idx];
  const extra = [
    "伝説の学者","神話の知者","宇宙の覇者","時の学神","無限の賢者"
  ];
  return extra[idx % extra.length] + ` Lv.${level}`;
}

// ========== STORAGE HELPERS (localStorage) ==========
async function loadData(key) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch { return null; }
}
async function saveData(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function getWeekDates() {
  const dates = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dates.push(d.toISOString().split("T")[0]);
  }
  return dates;
}

// ========== MAIN APP ==========
export default function StudyApp() {
  const [screen, setScreen] = useState("home"); // home | stopwatch | pomodoro | stats | profile
  const [userData, setUserData] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const d = await loadData("studyapp_data");
      if (d) {
        setUserData(d);
      } else {
        setUserData(getDefaultData());
      }
      setLoaded(true);
    })();
  }, []);

  const updateUserData = useCallback(async (updater) => {
    setUserData(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveData("studyapp_data", next);
      return next;
    });
  }, []);

  if (!loaded || !userData) {
    return <div style={{ display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:"#0f0c29",color:"#fff",fontFamily:"serif",fontSize:"1.5rem" }}>読み込み中...</div>;
  }

  const { level, remaining } = levelFromMinutes(userData.totalStudyMins);
  const bgStyle = BACKGROUNDS[userData.activeBg ?? 0]?.style || BACKGROUNDS[0].style;

  const screens = { home: HomeScreen, stopwatch: StopwatchScreen, pomodoro: PomodoroScreen, stats: StatsScreen, profile: ProfileScreen };
  const Screen = screens[screen] || HomeScreen;

  return (
    <div style={{ minHeight:"100vh", ...bgStyle, fontFamily:"'Noto Serif JP', serif", color:"#fff", position:"relative", overflow:"hidden" }}>
      <ParticlesBg />
      <Screen
        userData={userData}
        updateUserData={updateUserData}
        setScreen={setScreen}
        level={level}
        remaining={remaining}
        bgStyle={bgStyle}
      />
    </div>
  );
}

function getDefaultData() {
  return {
    totalStudyMins: 0,
    todayStudyMins: 0,
    lastStudyDate: null,
    streakDays: 0,
    maxStreakDays: 0,
    maxDailyMins: 0,
    totalStudyDays: 0,
    maxContinuousMins: 0,
    currentContinuousMins: 0,
    dailyRecords: {}, // { "2024-01-01": { total: mins, subjects: { 英語: mins } } }
    activeBg: 0,
    activeTitle: null,
    selectedSubject: "指定なし",
  };
}

// ========== PARTICLES ==========
function ParticlesBg() {
  return (
    <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:0 }}>
      {Array.from({length:20}).map((_,i) => (
        <div key={i} style={{
          position:"absolute",
          width: `${2+Math.random()*3}px`,
          height: `${2+Math.random()*3}px`,
          background: `rgba(255,255,255,${0.1+Math.random()*0.3})`,
          borderRadius:"50%",
          left: `${Math.random()*100}%`,
          top: `${Math.random()*100}%`,
          animation: `float ${4+Math.random()*8}s ease-in-out infinite`,
          animationDelay: `${Math.random()*8}s`,
        }} />
      ))}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;700;900&family=Rajdhani:wght@400;600;700&family=Share+Tech+Mono&display=swap');
        @keyframes float {
          0%,100% { transform: translateY(0px) scale(1); opacity:0.3; }
          50% { transform: translateY(-20px) scale(1.2); opacity:0.8; }
        }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.5;} }
        @keyframes spin { from{transform:rotate(0deg);} to{transform:rotate(360deg);} }
        @keyframes lvlup { 0%{transform:scale(1);} 50%{transform:scale(1.3);} 100%{transform:scale(1);} }
        @keyframes slideIn { from{transform:translateY(30px);opacity:0;} to{transform:translateY(0);opacity:1;} }
        ::-webkit-scrollbar { width:4px; }
        ::-webkit-scrollbar-track { background:rgba(255,255,255,0.05); }
        ::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.2); border-radius:2px; }
      `}</style>
    </div>
  );
}

// ========== HOME SCREEN ==========
function HomeScreen({ userData, updateUserData, setScreen, level, remaining }) {
  const weekDates = getWeekDates();
  const weekData = weekDates.map(d => userData.dailyRecords[d] || { total: 0, subjects: {} });
  const maxMins = Math.max(...weekData.map(d => d.total), 1);
  const dayLabels = ["日","月","火","水","木","金","土"];

  const { level: lv } = levelFromMinutes(userData.totalStudyMins);
  const nextLvMins = minutesToNextLevel(lv);
  const pct = nextLvMins > 0 ? Math.min(remaining / nextLvMins * 100, 100) : 100;

  return (
    <div style={{ position:"relative", zIndex:1, padding:"20px", maxWidth:"480px", margin:"0 auto", minHeight:"100vh" }}>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"24px" }}>
        <div>
          <div style={{ fontSize:"0.7rem", color:"rgba(255,255,255,0.5)", letterSpacing:"3px", textTransform:"uppercase" }}>STUDY TRACKER</div>
          <div style={{ fontSize:"1.4rem", fontWeight:"900", fontFamily:"'Share Tech Mono', monospace", color:"#fff" }}>勉強記録</div>
        </div>
        <button onClick={() => setScreen("profile")} style={{
          background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.2)",
          borderRadius:"16px", padding:"10px 16px", color:"#fff", cursor:"pointer",
          animation: "slideIn 0.5s ease"
        }}>
          <div style={{ fontSize:"0.65rem", color:"rgba(255,255,255,0.5)" }}>LEVEL</div>
          <div style={{ fontFamily:"'Share Tech Mono', monospace", fontWeight:"900", fontSize:"1.2rem", color:"#FFD700" }}>{lv}</div>
          {userData.activeTitle && <div style={{ fontSize:"0.6rem", color:"#aaa", maxWidth:"80px", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{userData.activeTitle}</div>}
        </button>
      </div>

      {/* XP Bar */}
      <div style={{ marginBottom:"24px", background:"rgba(0,0,0,0.3)", borderRadius:"12px", padding:"12px 16px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", fontSize:"0.7rem", color:"rgba(255,255,255,0.5)", marginBottom:"6px" }}>
          <span>Lv.{lv} → Lv.{lv+1}</span>
          <span>{remaining.toFixed(1)} / {nextLvMins} 分</span>
        </div>
        <div style={{ height:"8px", background:"rgba(255,255,255,0.1)", borderRadius:"4px", overflow:"hidden" }}>
          <div style={{ height:"100%", width:`${pct}%`, background:"linear-gradient(90deg,#4FC3F7,#9c27b0)", borderRadius:"4px", transition:"width 0.5s" }} />
        </div>
      </div>

      {/* Mode Buttons */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px", marginBottom:"24px" }}>
        <ModeButton icon="⏱" label="ストップウォッチ" onClick={() => setScreen("stopwatch")} color="#4FC3F7" />
        <ModeButton icon="🍅" label="ポモドーロ" onClick={() => setScreen("pomodoro")} color="#FF6B6B" />
      </div>

      {/* Weekly Graph */}
      <div style={{ background:"rgba(0,0,0,0.3)", borderRadius:"20px", padding:"20px", marginBottom:"16px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"16px" }}>
          <div style={{ fontSize:"0.9rem", fontWeight:"700", color:"rgba(255,255,255,0.8)" }}>📊 今週の記録</div>
          <button onClick={() => setScreen("stats")} style={{ fontSize:"0.7rem", color:"#4FC3F7", background:"none", border:"none", cursor:"pointer", padding:"4px 8px" }}>詳細 →</button>
        </div>
        <div style={{ display:"flex", alignItems:"flex-end", gap:"6px", height:"100px" }}>
          {weekDates.map((date, i) => {
            const rec = weekData[i];
            const h = Math.max((rec.total / maxMins) * 90, rec.total > 0 ? 4 : 0);
            const dow = new Date(date + "T00:00:00").getDay();
            const isToday = date === todayStr();
            return (
              <div key={date} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:"4px" }}>
                <div style={{ width:"100%", height:"90px", display:"flex", alignItems:"flex-end" }}>
                  <div style={{
                    width:"100%", height:`${h}px`, minHeight: rec.total > 0 ? "4px" : "0",
                    borderRadius:"4px 4px 0 0", overflow:"hidden",
                    background: rec.total > 0 ? "rgba(79,195,247,0.3)" : "rgba(255,255,255,0.05)",
                    border: isToday ? "1px solid #4FC3F7" : "none",
                    position:"relative"
                  }}>
                    {rec.total > 0 && Object.entries(rec.subjects).map(([subj, mins], si) => {
                      const pctH = (mins / rec.total) * 100;
                      return <div key={subj} style={{ position:"absolute", bottom:`${Object.entries(rec.subjects).slice(0,si).reduce((a,[,m])=>a+(m/rec.total*100),0)}%`, left:0, right:0, height:`${pctH}%`, background: SUBJECT_COLORS[subj] || "#aaa", opacity:0.7 }} />;
                    })}
                  </div>
                </div>
                <div style={{ fontSize:"0.6rem", color: isToday ? "#4FC3F7" : "rgba(255,255,255,0.4)" }}>{dayLabels[dow]}</div>
              </div>
            );
          })}
        </div>
        {/* Legend */}
        <div style={{ display:"flex", flexWrap:"wrap", gap:"8px", marginTop:"12px" }}>
          {SUBJECTS.filter(s => weekData.some(d => d.subjects[s])).map(s => (
            <div key={s} style={{ display:"flex", alignItems:"center", gap:"4px", fontSize:"0.65rem", color:"rgba(255,255,255,0.6)" }}>
              <div style={{ width:"8px", height:"8px", borderRadius:"2px", background: SUBJECT_COLORS[s] }} />
              {s}
            </div>
          ))}
        </div>
      </div>

      {/* Today stats */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px" }}>
        <StatCard label="今日" value={fmtMins(userData.dailyRecords[todayStr()]?.total || 0)} />
        <StatCard label="連続" value={`${userData.streakDays}日`} />
      </div>
    </div>
  );
}

function ModeButton({ icon, label, onClick, color }) {
  return (
    <button onClick={onClick} style={{
      background:`linear-gradient(135deg, ${color}22, ${color}11)`,
      border:`1px solid ${color}55`,
      borderRadius:"16px", padding:"20px 16px", color:"#fff", cursor:"pointer",
      textAlign:"center", transition:"all 0.2s", animation:"slideIn 0.4s ease"
    }}
    onMouseEnter={e => { e.currentTarget.style.transform="scale(1.03)"; e.currentTarget.style.borderColor=color; }}
    onMouseLeave={e => { e.currentTarget.style.transform="scale(1)"; e.currentTarget.style.borderColor=`${color}55`; }}
    >
      <div style={{ fontSize:"2rem" }}>{icon}</div>
      <div style={{ fontSize:"0.8rem", marginTop:"8px", fontWeight:"700" }}>{label}</div>
    </button>
  );
}

function StatCard({ label, value }) {
  return (
    <div style={{ background:"rgba(0,0,0,0.3)", borderRadius:"12px", padding:"12px 16px", textAlign:"center" }}>
      <div style={{ fontSize:"0.65rem", color:"rgba(255,255,255,0.4)", marginBottom:"4px" }}>{label}</div>
      <div style={{ fontFamily:"'Share Tech Mono', monospace", fontWeight:"700", fontSize:"1.1rem" }}>{value}</div>
    </div>
  );
}

// ========== SUBJECT SELECTOR ==========
function SubjectSelector({ selected, onChange, style }) {
  return (
    <div style={{ display:"flex", flexWrap:"wrap", gap:"8px", justifyContent:"center", ...style }}>
      {SUBJECTS.map(s => (
        <button key={s} onClick={() => onChange(s)} style={{
          padding:"8px 14px", borderRadius:"20px", fontSize:"0.8rem", cursor:"pointer",
          background: selected === s ? SUBJECT_COLORS[s] : "rgba(255,255,255,0.08)",
          color: selected === s ? "#000" : "#fff",
          border: selected === s ? "none" : "1px solid rgba(255,255,255,0.2)",
          fontWeight: selected === s ? "700" : "400",
          transition:"all 0.2s",
        }}>{s}</button>
      ))}
    </div>
  );
}

// ========== RECORD SESSION ==========
function recordSession(userData, subject, durationMins) {
  if (durationMins <= 0) return userData;
  const next = { ...userData };
  next.totalStudyMins = (next.totalStudyMins || 0) + durationMins;
  next.currentContinuousMins = (next.currentContinuousMins || 0) + durationMins;
  next.maxContinuousMins = Math.max(next.maxContinuousMins || 0, next.currentContinuousMins);

  const today = todayStr();
  const recs = { ...(next.dailyRecords || {}) };
  const dayRec = { ...(recs[today] || { total: 0, subjects: {} }) };
  dayRec.total = (dayRec.total || 0) + durationMins;
  dayRec.subjects = { ...dayRec.subjects };
  dayRec.subjects[subject] = (dayRec.subjects[subject] || 0) + durationMins;
  recs[today] = dayRec;
  next.dailyRecords = recs;

  next.maxDailyMins = Math.max(next.maxDailyMins || 0, dayRec.total);

  // streak
  if (next.lastStudyDate !== today) {
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
    const yStr = yesterday.toISOString().split("T")[0];
    if (next.lastStudyDate === yStr) {
      next.streakDays = (next.streakDays || 0) + 1;
    } else if (next.lastStudyDate !== today) {
      next.streakDays = 1;
    }
    next.maxStreakDays = Math.max(next.maxStreakDays || 0, next.streakDays);
    next.totalStudyDays = (next.totalStudyDays || 0) + 1;
    next.lastStudyDate = today;
  }

  return next;
}

// ========== STOPWATCH SCREEN ==========
function StopwatchScreen({ userData, updateUserData, setScreen, level, remaining }) {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // seconds
  const [subject, setSubject] = useState(userData.selectedSubject || "指定なし");
  const [showSubject, setShowSubject] = useState(false);
  const [levelUp, setLevelUp] = useState(false);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(null);
  const accRef = useRef(0);

  useEffect(() => {
    if (running) {
      startTimeRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        setElapsed(accRef.current + Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 500);
    } else {
      clearInterval(intervalRef.current);
      if (startTimeRef.current) {
        accRef.current += Math.floor((Date.now() - startTimeRef.current) / 1000);
        startTimeRef.current = null;
      }
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const handleStart = () => {
    setShowSubject(true);
  };
  const handleSubjectSelect = (s) => {
    setSubject(s);
    setShowSubject(false);
    setRunning(true);
    updateUserData(prev => ({ ...prev, selectedSubject: s }));
  };
  const handleStop = () => {
    setRunning(false);
    const mins = accRef.current / 60;
    if (mins > 0) {
      const prevLv = levelFromMinutes(userData.totalStudyMins).level;
      updateUserData(prev => {
        const next = recordSession(prev, subject, mins);
        const newLv = levelFromMinutes(next.totalStudyMins).level;
        if (newLv > prevLv) setLevelUp(true);
        return next;
      });
    }
    accRef.current = 0;
    setElapsed(0);
  };
  const handleReset = () => {
    setRunning(false);
    clearInterval(intervalRef.current);
    accRef.current = 0;
    startTimeRef.current = null;
    setElapsed(0);
  };

  const hh = Math.floor(elapsed / 3600);
  const mm = Math.floor((elapsed % 3600) / 60);
  const ss = elapsed % 60;

  return (
    <div style={{ position:"relative", zIndex:1, padding:"20px", maxWidth:"480px", margin:"0 auto", minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      <TopBar onBack={() => setScreen("home")} title="ストップウォッチ" />
      {levelUp && <LevelUpBanner level={levelFromMinutes(userData.totalStudyMins).level} onClose={() => setLevelUp(false)} />}
      {showSubject && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:100, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <div style={{ background:"#1a1a2e", borderRadius:"20px", padding:"24px", maxWidth:"340px", width:"90%" }}>
            <div style={{ fontSize:"1rem", fontWeight:"700", marginBottom:"16px", textAlign:"center" }}>科目を選択</div>
            <SubjectSelector selected={subject} onChange={handleSubjectSelect} />
            <button onClick={() => setShowSubject(false)} style={{ marginTop:"16px", width:"100%", padding:"10px", background:"rgba(255,255,255,0.1)", border:"none", borderRadius:"10px", color:"#fff", cursor:"pointer" }}>キャンセル</button>
          </div>
        </div>
      )}
      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:"32px" }}>
        {/* Timer Display */}
        <div style={{ textAlign:"center" }}>
          <div style={{ fontFamily:"'Share Tech Mono', monospace", fontSize:"4rem", fontWeight:"900", letterSpacing:"4px",
            textShadow: running ? "0 0 30px rgba(79,195,247,0.8)" : "none",
            color: running ? "#4FC3F7" : "#fff", transition:"all 0.3s" }}>
            {String(hh).padStart(2,"0")}:{String(mm).padStart(2,"0")}:{String(ss).padStart(2,"0")}
          </div>
          {running && <div style={{ marginTop:"8px", fontSize:"0.8rem", color:"rgba(255,255,255,0.5)", animation:"pulse 2s infinite" }}>● 計測中</div>}
        </div>

        {/* Subject change during running */}
        {running && (
          <div>
            <div style={{ fontSize:"0.7rem", color:"rgba(255,255,255,0.4)", textAlign:"center", marginBottom:"8px" }}>勉強中の科目</div>
            <SubjectSelector selected={subject} onChange={s => { setSubject(s); updateUserData(prev => ({...prev, selectedSubject: s})); }} />
          </div>
        )}

        {/* Controls */}
        <div style={{ display:"flex", gap:"16px" }}>
          {!running && elapsed === 0 && (
            <BigBtn onClick={handleStart} color="#4FC3F7" label="開始" icon="▶" />
          )}
          {running && (
            <BigBtn onClick={handleStop} color="#FF6B6B" label="停止" icon="■" />
          )}
          {!running && elapsed > 0 && (
            <>
              <BigBtn onClick={() => setRunning(true)} color="#4FC3F7" label="再開" icon="▶" />
              <BigBtn onClick={handleStop} color="#FF6B6B" label="保存" icon="✓" />
              <BigBtn onClick={handleReset} color="#aaa" label="リセット" icon="↺" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ========== POMODORO SCREEN ==========
function PomodoroScreen({ userData, updateUserData, setScreen }) {
  const WORK = 25 * 60;
  const BREAK = 5 * 60;
  const [phase, setPhase] = useState("work");
  const [timeLeft, setTimeLeft] = useState(WORK);
  const [running, setRunning] = useState(false);
  const [subject, setSubject] = useState(userData.selectedSubject || "指定なし");
  const [showSubject, setShowSubject] = useState(false);
  const [session, setSession] = useState(0);
  const [levelUp, setLevelUp] = useState(false);
  const [finished, setFinished] = useState(false); // alarm ringing state
  const intervalRef = useRef(null);
  const endTimeRef = useRef(null); // absolute end timestamp for background timer
  const audioCtxRef = useRef(null);

  // Play alarm using Web Audio API
  const playAlarm = useCallback(() => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = ctx;
      const freqs = [880, 1100, 880, 1100, 880];
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = "sine";
        const t = ctx.currentTime + i * 0.3;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.4, t + 0.05);
        gain.gain.linearRampToValueAtTime(0, t + 0.25);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    } catch(e) {}
  }, []);

  const stopAlarm = useCallback(() => {
    try { audioCtxRef.current?.close(); } catch(e) {}
  }, []);

  const handlePhaseEnd = useCallback((currentPhase, currentSubject) => {
    playAlarm();
    setRunning(false);
    setFinished(true);
    if (currentPhase === "work") {
      const mins = WORK / 60;
      updateUserData(prev => {
        const prevLv = levelFromMinutes(prev.totalStudyMins).level;
        const next = recordSession(prev, currentSubject, mins);
        const newLv = levelFromMinutes(next.totalStudyMins).level;
        if (newLv > prevLv) setLevelUp(true);
        return next;
      });
    }
  }, [playAlarm, updateUserData]);

  // Tick — uses absolute end time so background tabs catch up
  useEffect(() => {
    if (!running) { clearInterval(intervalRef.current); return; }
    intervalRef.current = setInterval(() => {
      if (!endTimeRef.current) return;
      const left = Math.round((endTimeRef.current - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(intervalRef.current);
        setTimeLeft(0);
        handlePhaseEnd(phase, subject);
      } else {
        setTimeLeft(left);
      }
    }, 500);
    return () => clearInterval(intervalRef.current);
  }, [running, phase, subject, handlePhaseEnd]);

  const startTimer = (seconds) => {
    endTimeRef.current = Date.now() + seconds * 1000;
    setTimeLeft(seconds);
    setRunning(true);
    setFinished(false);
  };

  const handleStart = () => {
    if (phase === "work") setShowSubject(true);
    else startTimer(timeLeft > 0 ? timeLeft : BREAK);
  };

  const handlePause = () => {
    setRunning(false);
    endTimeRef.current = null;
  };

  const handleResume = () => {
    endTimeRef.current = Date.now() + timeLeft * 1000;
    setRunning(true);
  };

  const handleNextPhase = () => {
    stopAlarm();
    setFinished(false);
    if (phase === "work") {
      setPhase("break");
      setSession(s => s + 1);
      startTimer(BREAK);
    } else {
      setPhase("work");
      setShowSubject(true);
    }
  };

  const handleExtend = () => {
    stopAlarm();
    setFinished(false);
    const ext = 5 * 60;
    endTimeRef.current = Date.now() + ext * 1000;
    setTimeLeft(ext);
    setRunning(true);
  };

  const handleReset = () => {
    stopAlarm();
    setRunning(false);
    setFinished(false);
    setPhase("work");
    setTimeLeft(WORK);
    endTimeRef.current = null;
  };

  const mm = Math.floor(timeLeft / 60);
  const ss = timeLeft % 60;
  const total = phase === "work" ? WORK : BREAK;
  const pct = finished ? 100 : ((total - timeLeft) / total) * 100;
  const color = phase === "work" ? "#FF6B6B" : "#4FC3F7";

  return (
    <div style={{ position:"relative", zIndex:1, padding:"20px", maxWidth:"480px", margin:"0 auto", minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      <TopBar onBack={() => { handleReset(); setScreen("home"); }} title="ポモドーロ" />
      {levelUp && <LevelUpBanner level={levelFromMinutes(userData.totalStudyMins).level} onClose={() => setLevelUp(false)} />}
      {showSubject && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:100, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <div style={{ background:"#1a1a2e", borderRadius:"20px", padding:"24px", maxWidth:"340px", width:"90%" }}>
            <div style={{ fontSize:"1rem", fontWeight:"700", marginBottom:"16px", textAlign:"center" }}>科目を選択</div>
            <SubjectSelector selected={subject} onChange={s => {
              setSubject(s);
              setShowSubject(false);
              updateUserData(prev => ({...prev, selectedSubject: s}));
              startTimer(phase === "work" ? WORK : timeLeft);
            }} />
            <button onClick={() => setShowSubject(false)} style={{ marginTop:"16px", width:"100%", padding:"10px", background:"rgba(255,255,255,0.1)", border:"none", borderRadius:"10px", color:"#fff", cursor:"pointer" }}>キャンセル</button>
          </div>
        </div>
      )}

      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:"28px" }}>
        <div style={{ display:"flex", gap:"8px" }}>
          <PhaseTag active={phase==="work"} color="#FF6B6B" label="🍅 勉強 25分" />
          <PhaseTag active={phase==="break"} color="#4FC3F7" label="☕ 休憩 5分" />
        </div>

        {/* Circle timer */}
        <div style={{ position:"relative", width:"220px", height:"220px" }}>
          <svg viewBox="0 0 100 100" style={{ transform:"rotate(-90deg)", width:"100%", height:"100%" }}>
            <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
            <circle cx="50" cy="50" r="45" fill="none" stroke={color} strokeWidth="4"
              strokeDasharray={`${2*Math.PI*45}`}
              strokeDashoffset={`${2*Math.PI*45*(1-pct/100)}`}
              strokeLinecap="round"
              style={{ transition:"stroke-dashoffset 1s linear", filter:`drop-shadow(0 0 8px ${color})${finished?" drop-shadow(0 0 20px "+color+")":""}` }}
            />
          </svg>
          <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
            {finished ? (
              <div style={{ fontSize:"2.5rem", animation:"pulse 0.8s ease infinite" }}>
                {phase === "work" ? "🎉" : "📚"}
              </div>
            ) : (
              <div style={{ fontFamily:"'Share Tech Mono', monospace", fontSize:"2.8rem", fontWeight:"900", color, textShadow:`0 0 20px ${color}` }}>
                {String(mm).padStart(2,"0")}:{String(ss).padStart(2,"0")}
              </div>
            )}
            <div style={{ fontSize:"0.7rem", color:"rgba(255,255,255,0.4)", marginTop:"4px" }}>
              {finished ? (phase === "work" ? "勉強終了！" : "休憩終了！") : `セッション ${session+1}`}
            </div>
          </div>
        </div>

        {/* Subject selector */}
        {!finished && (running || phase === "work") && (
          <div>
            <div style={{ fontSize:"0.7rem", color:"rgba(255,255,255,0.4)", textAlign:"center", marginBottom:"8px" }}>
              {phase === "work" ? "勉強中の科目" : "次の科目"}
            </div>
            <SubjectSelector selected={subject} onChange={s => { setSubject(s); updateUserData(prev => ({...prev, selectedSubject: s})); }} />
          </div>
        )}

        {/* Controls */}
        <div style={{ display:"flex", gap:"12px", flexWrap:"wrap", justifyContent:"center" }}>
          {finished ? (
            <>
              <BigBtn onClick={handleNextPhase} color={phase==="work"?"#4FC3F7":"#FF6B6B"} label={phase==="work"?"休憩へ":"勉強へ"} icon={phase==="work"?"☕":"🍅"} />
              {phase === "work" && (
                <BigBtn onClick={handleExtend} color="#FFD700" label="+5分延長" icon="⏰" />
              )}
              <BigBtn onClick={handleReset} color="rgba(255,255,255,0.2)" label="リセット" icon="↺" />
            </>
          ) : (
            <>
              {!running && <BigBtn onClick={handleStart} color={color} label="開始" icon="▶" />}
              {running && <BigBtn onClick={handlePause} color="#aaa" label="一時停止" icon="⏸" />}
              {!running && timeLeft < (phase==="work"?WORK:BREAK) && timeLeft > 0 && (
                <BigBtn onClick={handleResume} color={color} label="再開" icon="▶" />
              )}
              <BigBtn onClick={handleReset} color="rgba(255,255,255,0.2)" label="リセット" icon="↺" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PhaseTag({ active, color, label }) {
  return (
    <div style={{
      padding:"6px 14px", borderRadius:"20px", fontSize:"0.75rem",
      background: active ? `${color}33` : "rgba(255,255,255,0.05)",
      border: `1px solid ${active ? color : "rgba(255,255,255,0.1)"}`,
      color: active ? color : "rgba(255,255,255,0.4)",
      fontWeight: active ? "700" : "400"
    }}>{label}</div>
  );
}

// ========== STATS SCREEN ==========
function StatsScreen({ userData, setScreen }) {
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState(null);

  const totalMins = userData.totalStudyMins || 0;
  const today = todayStr();
  const todayMins = userData.dailyRecords?.[today]?.total || 0;

  const daysInMonth = new Date(calYear, calMonth+1, 0).getDate();
  const firstDow = new Date(calYear, calMonth, 1).getDay();

  const monthDays = Array.from({length: daysInMonth}, (_,i) => {
    const d = `${calYear}-${String(calMonth+1).padStart(2,"0")}-${String(i+1).padStart(2,"0")}`;
    return { date: d, rec: userData.dailyRecords?.[d] || null };
  });

  const maxDayMins = Math.max(...Object.values(userData.dailyRecords || {}).map(r => r.total || 0), 1);

  return (
    <div style={{ position:"relative", zIndex:1, padding:"20px", maxWidth:"480px", margin:"0 auto", minHeight:"100vh" }}>
      <TopBar onBack={() => setScreen("home")} title="記録・統計" />
      
      {/* Stats grid */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px", marginBottom:"20px" }}>
        {[
          { label:"累計勉強時間", value: fmtMins(totalMins) },
          { label:"今日の勉強時間", value: fmtMins(todayMins) },
          { label:"最大連続勉強時間", value: fmtMins(userData.maxContinuousMins || 0) },
          { label:"1日最大勉強時間", value: fmtMins(userData.maxDailyMins || 0) },
          { label:"累計勉強日数", value: `${userData.totalStudyDays || 0}日` },
          { label:"連続勉強日数", value: `${userData.streakDays || 0}日` },
        ].map(s => (
          <div key={s.label} style={{ background:"rgba(0,0,0,0.3)", borderRadius:"12px", padding:"12px" }}>
            <div style={{ fontSize:"0.6rem", color:"rgba(255,255,255,0.4)", marginBottom:"4px" }}>{s.label}</div>
            <div style={{ fontFamily:"'Share Tech Mono', monospace", fontWeight:"700", fontSize:"1rem", color:"#4FC3F7" }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Calendar */}
      <div style={{ background:"rgba(0,0,0,0.3)", borderRadius:"20px", padding:"16px", marginBottom:"16px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"12px" }}>
          <button onClick={() => { if (calMonth === 0) { setCalYear(y=>y-1); setCalMonth(11); } else setCalMonth(m=>m-1); }} style={{ background:"none", border:"none", color:"#fff", cursor:"pointer", fontSize:"1.2rem" }}>‹</button>
          <div style={{ fontSize:"0.9rem", fontWeight:"700" }}>{calYear}年{calMonth+1}月</div>
          <button onClick={() => { if (calMonth === 11) { setCalYear(y=>y+1); setCalMonth(0); } else setCalMonth(m=>m+1); }} style={{ background:"none", border:"none", color:"#fff", cursor:"pointer", fontSize:"1.2rem" }}>›</button>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:"3px", textAlign:"center" }}>
          {["日","月","火","水","木","金","土"].map(d => (
            <div key={d} style={{ fontSize:"0.6rem", color:"rgba(255,255,255,0.3)", padding:"4px 0" }}>{d}</div>
          ))}
          {Array.from({length: firstDow}).map((_,i) => <div key={`e${i}`} />)}
          {monthDays.map(({ date, rec }) => {
            const intensity = rec ? Math.min(rec.total / maxDayMins, 1) : 0;
            const isToday = date === today;
            return (
              <button key={date} onClick={() => setSelectedDay(selectedDay === date ? null : date)} style={{
                aspect:"auto", padding:"4px 0", borderRadius:"6px", border: isToday ? "1px solid #4FC3F7" : "none",
                background: rec ? `rgba(79,195,247,${0.15 + intensity * 0.6})` : "rgba(255,255,255,0.04)",
                color: rec ? "#fff" : "rgba(255,255,255,0.3)", cursor:"pointer", fontSize:"0.65rem",
                outline: selectedDay === date ? "2px solid #FFD700" : "none"
              }}>
                {new Date(date+"T00:00:00").getDate()}
              </button>
            );
          })}
        </div>
        {selectedDay && userData.dailyRecords?.[selectedDay] && (
          <div style={{ marginTop:"12px", padding:"12px", background:"rgba(255,255,255,0.05)", borderRadius:"12px", animation:"slideIn 0.3s ease" }}>
            <div style={{ fontSize:"0.75rem", fontWeight:"700", marginBottom:"8px" }}>{selectedDay}</div>
            <div style={{ fontSize:"0.75rem", color:"#4FC3F7", marginBottom:"8px" }}>合計: {fmtMins(userData.dailyRecords[selectedDay].total)}</div>
            {Object.entries(userData.dailyRecords[selectedDay].subjects).map(([s, m]) => (
              <div key={s} style={{ display:"flex", justifyContent:"space-between", fontSize:"0.7rem", color:"rgba(255,255,255,0.7)", marginBottom:"4px" }}>
                <span style={{ display:"flex", alignItems:"center", gap:"6px" }}>
                  <span style={{ width:"8px", height:"8px", borderRadius:"2px", background:SUBJECT_COLORS[s], display:"inline-block" }} />
                  {s}
                </span>
                <span>{fmtMins(m)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ========== PROFILE SCREEN ==========
function ProfileScreen({ userData, updateUserData, setScreen }) {
  const { level, remaining } = levelFromMinutes(userData.totalStudyMins);
  const nextLvMins = minutesToNextLevel(level);
  const pct = nextLvMins > 0 ? Math.min(remaining / nextLvMins * 100, 100) : 100;

  const unlockedBgs = [0, ...BG_UNLOCK_LEVELS.filter(l => l <= level).map((l, i) => i+1)];
  const unlockedTitles = getTitlesForLevel(level);
  const [tab, setTab] = useState("bg");

  return (
    <div style={{ position:"relative", zIndex:1, padding:"20px", maxWidth:"480px", margin:"0 auto", minHeight:"100vh" }}>
      <TopBar onBack={() => setScreen("home")} title="プロフィール" />

      {/* Level card */}
      <div style={{ background:"rgba(0,0,0,0.4)", borderRadius:"20px", padding:"24px", marginBottom:"20px", textAlign:"center", border:"1px solid rgba(255,215,0,0.3)" }}>
        <div style={{ fontSize:"0.7rem", color:"rgba(255,255,255,0.4)", letterSpacing:"3px" }}>LEVEL</div>
        <div style={{ fontFamily:"'Share Tech Mono', monospace", fontSize:"4rem", fontWeight:"900", color:"#FFD700", textShadow:"0 0 30px rgba(255,215,0,0.6)", animation:"lvlup 3s ease infinite" }}>{level}</div>
        {userData.activeTitle && <div style={{ fontSize:"0.85rem", color:"#FFD700", marginBottom:"8px" }}>{userData.activeTitle}</div>}
        <div style={{ fontSize:"0.7rem", color:"rgba(255,255,255,0.4)", marginBottom:"8px" }}>{remaining.toFixed(1)} / {nextLvMins} 分</div>
        <div style={{ height:"6px", background:"rgba(255,255,255,0.1)", borderRadius:"3px", overflow:"hidden" }}>
          <div style={{ height:"100%", width:`${pct}%`, background:"linear-gradient(90deg,#FFD700,#FF8C00)", borderRadius:"3px" }} />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:"8px", marginBottom:"16px" }}>
        {[["bg","🖼 背景"],["title","🏆 称号"]].map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex:1, padding:"10px", borderRadius:"10px", border:"none", cursor:"pointer",
            background: tab===t ? "rgba(255,215,0,0.2)" : "rgba(255,255,255,0.05)",
            color: tab===t ? "#FFD700" : "rgba(255,255,255,0.5)",
            fontWeight: tab===t ? "700" : "400", fontSize:"0.8rem"
          }}>{label}</button>
        ))}
      </div>

      {tab === "bg" && (
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px" }}>
          {BACKGROUNDS.slice(0, Math.max(...unlockedBgs)+1).map((bg, i) => {
            const unlocked = unlockedBgs.includes(i);
            const active = userData.activeBg === i;
            return (
              <button key={i} disabled={!unlocked} onClick={() => unlocked && updateUserData(prev => ({...prev, activeBg: i}))} style={{
                borderRadius:"12px", overflow:"hidden", border: active ? "2px solid #FFD700" : "1px solid rgba(255,255,255,0.1)",
                cursor: unlocked ? "pointer" : "default", opacity: unlocked ? 1 : 0.3, padding:0, position:"relative"
              }}>
                <div style={{ ...bg.style, height:"60px" }} />
                <div style={{ padding:"6px", background:"rgba(0,0,0,0.5)", fontSize:"0.7rem", color: active ? "#FFD700" : "#fff" }}>
                  {bg.name}
                  {active && " ✓"}
                </div>
                {!unlocked && <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.2rem" }}>🔒</div>}
              </button>
            );
          })}
          {level < 5 && <div style={{ gridColumn:"1/-1", fontSize:"0.7rem", color:"rgba(255,255,255,0.3)", textAlign:"center", padding:"8px" }}>Lv.5で次の背景が解放されます</div>}
        </div>
      )}

      {tab === "title" && (
        <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
          {unlockedTitles.length === 0 && <div style={{ textAlign:"center", color:"rgba(255,255,255,0.3)", padding:"20px", fontSize:"0.8rem" }}>Lv.20で最初の称号を獲得できます</div>}
          {unlockedTitles.map(t => (
            <button key={t} onClick={() => updateUserData(prev => ({...prev, activeTitle: prev.activeTitle === t ? null : t}))} style={{
              padding:"12px 16px", borderRadius:"12px", textAlign:"left", cursor:"pointer",
              background: userData.activeTitle === t ? "rgba(255,215,0,0.15)" : "rgba(255,255,255,0.05)",
              border: userData.activeTitle === t ? "1px solid #FFD700" : "1px solid rgba(255,255,255,0.1)",
              color: userData.activeTitle === t ? "#FFD700" : "#fff", fontSize:"0.85rem",
              display:"flex", justifyContent:"space-between", alignItems:"center"
            }}>
              {t}
              {userData.activeTitle === t && <span>✓</span>}
            </button>
          ))}
          {level < 20 && <div style={{ textAlign:"center", color:"rgba(255,255,255,0.3)", padding:"8px", fontSize:"0.7rem" }}>Lv.{20 - (level%20 || 20)}で次の称号を獲得</div>}
        </div>
      )}
    </div>
  );
}

// ========== HELPERS ==========
function TopBar({ onBack, title }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"24px" }}>
      <button onClick={onBack} style={{ background:"rgba(255,255,255,0.1)", border:"none", borderRadius:"10px", padding:"8px 12px", color:"#fff", cursor:"pointer", fontSize:"1.1rem" }}>←</button>
      <div style={{ fontFamily:"'Share Tech Mono', monospace", fontWeight:"700", fontSize:"1rem" }}>{title}</div>
    </div>
  );
}

function BigBtn({ onClick, color, label, icon }) {
  return (
    <button onClick={onClick} style={{
      background:`${color}22`, border:`1px solid ${color}88`,
      borderRadius:"50px", padding:"14px 24px", color:"#fff", cursor:"pointer",
      display:"flex", flexDirection:"column", alignItems:"center", gap:"4px",
      minWidth:"72px", transition:"all 0.2s"
    }}
    onMouseEnter={e => e.currentTarget.style.background=`${color}44`}
    onMouseLeave={e => e.currentTarget.style.background=`${color}22`}
    >
      <span style={{ fontSize:"1.4rem" }}>{icon}</span>
      <span style={{ fontSize:"0.65rem" }}>{label}</span>
    </button>
  );
}

function LevelUpBanner({ level, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position:"fixed", top:"20px", left:"50%", transform:"translateX(-50%)", zIndex:200,
      background:"linear-gradient(135deg,#FFD700,#FF8C00)", borderRadius:"20px", padding:"16px 32px",
      textAlign:"center", animation:"lvlup 0.5s ease", boxShadow:"0 0 40px rgba(255,215,0,0.6)" }}>
      <div style={{ fontSize:"0.75rem", color:"rgba(0,0,0,0.7)", fontWeight:"700" }}>LEVEL UP!</div>
      <div style={{ fontFamily:"'Share Tech Mono', monospace", fontSize:"2rem", fontWeight:"900", color:"#000" }}>Lv.{level}</div>
    </div>
  );
}

function fmtMins(mins) {
  if (!mins) return "0分";
  const m = Math.floor(mins);
  if (m < 60) return `${m}分`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h}時間${rem}分` : `${h}時間`;
}
