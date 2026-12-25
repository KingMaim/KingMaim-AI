"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp, Bell, CalendarDays, Check, ChevronDown, Chrome, Clock3, Crown,
  File, FileText, Folder, Grid2X2, HardDrive, Image, Laptop, LockKeyhole,
  LogOut, Maximize2, Menu, MessageSquare, Minus, Monitor, MoreHorizontal,
  Music2, PanelLeft, Power, Search, Settings, ShieldCheck, Sparkles,
  Square, Trash2, UserRound, Wifi, X
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import NickotineSynth from "./components/NickotineSynth";

const APPS = [
  { id: "kingmaim", name: "KingMaim-AI", icon: Crown, color: "gold", description: "Your personal AI assistant" },
  { id: "nickotine", name: "NICK'OTINE-SYNTH", icon: Music2, color: "cyan", description: "Browser-based dual-oscillator sound lab" },
  { id: "explorer", name: "File Explorer", icon: Folder, color: "blue", description: "Browse your virtual files" },
  { id: "browser", name: "NDY Browser", icon: Chrome, color: "cyan", description: "Explore the web" },
  { id: "settings", name: "Settings", icon: Settings, color: "slate", description: "Personalize NDY-OS" },
  { id: "notepad", name: "Notepad", icon: FileText, color: "teal", description: "A simple text editor" },
  { id: "photos", name: "Photos", icon: Image, color: "purple", description: "Your picture library" },
  { id: "music", name: "Media Player", icon: Music2, color: "pink", description: "Your media library" },
  { id: "recycle", name: "Recycle Bin", icon: Trash2, color: "slate", description: "Recently deleted items" }
];

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key) : null;
}
function getClock() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function getDate() {
  return new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}

function AppIcon({ app, size = 22 }) {
  const Icon = app.icon;
  return <span className={"app-icon app-icon-" + app.color}><Icon size={size} strokeWidth={1.8} /></span>;
}

function KingMaimApp({ user, onSignIn }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [puterReady, setPuterReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const bottomRef = useRef(null);
  const supabase = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);
  useEffect(() => {
    supabase.current = getSupabase();
    if (!user || !supabase.current) return;
    loadHistory();
  }, [user]);

  async function loadHistory() {
    const { data, error } = await supabase.current.from("conversations")
      .select("id,title,updated_at").order("updated_at", { ascending: false }).limit(30);
    if (!error) setHistory(data || []);
  }
  async function openHistory(id) {
    if (!supabase.current) return;
    const { data, error } = await supabase.current.from("messages")
      .select("id,role,content,created_at").eq("conversation_id", id)
      .order("created_at", { ascending: true });
    if (error) { setNotice("Couldn't load this chat. Check the Supabase schema."); return; }
    setConversationId(id);
    setMessages((data || []).map((m) => ({ role: m.role, content: m.content })));
  }
  async function persistExchange(prompt, answer) {
    if (!supabase.current || !user) return;
    let id = conversationId;
    if (!id) {
      const { data, error } = await supabase.current.from("conversations")
        .insert({ user_id: user.id, title: prompt.slice(0, 60) }).select("id").single();
      if (error) { setNotice("Your answer worked, but the chat could not be saved. Check the Supabase schema."); return; }
      id = data.id;
      setConversationId(id);
    }
    const { error } = await supabase.current.from("messages").insert([
      { conversation_id: id, user_id: user.id, role: "user", content: prompt },
      { conversation_id: id, user_id: user.id, role: "assistant", content: answer }
    ]);
    if (error) setNotice("The chat worked, but saving messages failed.");
    await loadHistory();
  }

  async function sendMessage(value) {
    const prompt = (value || input).trim();
    if (!prompt || busy) return;
    setInput("");
    setNotice("");
    const transcript = [...messages, { role: "user", content: prompt }];
    setMessages(transcript);
    setBusy(true);
    try {
      const { puter } = await import("@heyputer/puter.js");
      const response = await puter.ai.chat(transcript, false, {
        model: "perplexity/sonar",
        stream: true
      });
      let content = "";
      setPuterReady(true);
      setMessages((old) => [...old, { role: "assistant", content: "" }]);
      for await (const part of response) {
        if (part?.type === "error") {
          throw new Error(part.message || "The AI stream returned an error.");
        }
        if (part?.type !== "text" || typeof part.text !== "string" || !part.text) continue;
        content += part.text;
        setMessages((old) => old.map((message, index) =>
          index === old.length - 1 && message.role === "assistant"
            ? { ...message, content }
            : message
        ));
      }
      if (!content.trim()) {
        throw new Error("The AI service returned an empty response.");
      }
      await persistExchange(prompt, content);
    } catch (error) {
      setMessages((old) => [...old, { role: "assistant", content: "I couldn't connect to the AI service. Please try again, and complete any Puter sign-in prompt if one appears." }]);
      setNotice(error?.message || "Puter.js could not complete the request.");
    } finally { setBusy(false); }
  }

  return (
    <div className="ai-app">
      <div className="ai-toolbar">
        <div className="ai-brand"><span className="ai-brand-mark"><Crown size={17} /></span><div><b>KingMaim-AI</b><small>Your intelligence, amplified</small></div></div>
        <div className="ai-toolbar-right"><span className={"ai-status " + (puterReady ? "ready" : "")}></span>{puterReady ? "AI connected" : "Puter AI"}<button className="ai-account" onClick={onSignIn}>{user ? <UserRound size={15} /> : "Sign in"}</button></div>
      </div>
      <div className="ai-workspace">
        {user && <aside className="ai-history"><button onClick={() => { setMessages([]); setConversationId(null); }}>＋ New chat</button><small>RECENT CHATS</small>{history.map((item) => <button key={item.id} className={conversationId === item.id ? "selected" : ""} onClick={() => openHistory(item.id)}><MessageSquare size={13} />{item.title}</button>)}</aside>}
        <div className="ai-content">
        {messages.length === 0 ? <div className="ai-welcome">
          <div className="ai-glow"><Crown size={30} /></div>
          <span className="ai-kicker"><Sparkles size={13} /> NDY-OS INTELLIGENCE</span>
          <h2>What are we<br /><em>making possible?</em></h2>
          <p>Your ideas deserve a powerful mind. Ask, create, research, and build with KingMaim.</p>
          <div className="ai-suggestions">
            {["Help me plan a project", "Explain a complex topic", "Write something creative", "Brainstorm a business idea"].map((v) => <button key={v} onClick={() => sendMessage(v)}><Sparkles size={14} />{v}<ArrowUp size={14} /></button>)}
          </div>
        </div> : <div className="ai-thread">
          {messages.map((m, i) => <div className={"ai-message ai-message-" + m.role} key={i}><span className="ai-message-avatar">{m.role === "assistant" ? <Crown size={15} /> : <UserRound size={15} />}</span><div><b>{m.role === "assistant" ? "KingMaim AI" : "You"}</b><p>{m.content}</p></div></div>)}
          {busy && <div className="ai-thinking"><span></span><span></span><span></span> KingMaim is thinking</div>}
          <div ref={bottomRef} />
        </div>}
        </div>
      </div>
      {notice && <div className="ai-notice">{notice}</div>}
      <form className="ai-composer" onSubmit={(e) => { e.preventDefault(); sendMessage(); }}>
        <textarea rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Ask KingMaim anything..." />
        <div className="ai-composer-bottom"><span>Powered by Puter.js · AI can make mistakes</span><button disabled={!input.trim() || busy} aria-label="Send message">{busy ? <span className="mini-spinner" /> : <ArrowUp size={18} />}</button></div>
      </form>
    </div>
  );
}

function ExplorerApp() {
  const [folder, setFolder] = useState("Home");
  const items = folder === "Home"
    ? [{ name: "Documents", type: "folder", detail: "Personal documents" }, { name: "Pictures", type: "folder", detail: "Image library" }, { name: "Music", type: "folder", detail: "Audio library" }, { name: "Desktop", type: "folder", detail: "Desktop items" }, { name: "Welcome to NDY-OS.txt", type: "file", detail: "2 KB · Text document" }]
    : [{ name: "Welcome to NDY-OS.txt", type: "file", detail: "2 KB · Text document" }];
  return <div className="explorer-app"><aside><b>Quick access</b>{["Home", "Desktop", "Documents", "Pictures", "Music", "Downloads"].map((x) => <button className={folder === x ? "selected" : ""} key={x} onClick={() => setFolder(x)}><Folder size={15} />{x}</button>)}</aside><section><div className="explorer-path"><ChevronDown size={14} /> NDY-OS <span>/</span> {folder}</div><div className="explorer-items">{items.map((x) => <button key={x.name}><span className={x.type === "folder" ? "folder-art" : "file-art"}>{x.type === "folder" ? <Folder size={26} /> : <FileText size={25} />}</span><b>{x.name}</b><small>{x.detail}</small></button>)}</div></section></div>;
}

function SettingsApp() {
  const [accent, setAccent] = useState("Gold");
  const [dark, setDark] = useState(true);
  return <div className="settings-app"><aside><div className="settings-user"><span><UserRound size={20} /></span><b>NDY User</b><small>Local virtual account</small></div>{["System", "Personalization", "Apps", "Accounts", "Privacy & security", "Windows Update"].map((x) => <button key={x} className={x === "Personalization" ? "selected" : ""}><Settings size={14} />{x}</button>)}</aside><section><span className="settings-eyebrow">PERSONALIZATION</span><h2>Make NDY-OS yours</h2><p>Customize the look and feel of your virtual desktop.</p><div className="settings-card"><b>Choose your mode</b><div className="mode-options"><button className={dark ? "chosen" : ""} onClick={() => setDark(true)}><span className="mode-preview dark-preview"></span>Dark</button><button className={!dark ? "chosen" : ""} onClick={() => setDark(false)}><span className="mode-preview light-preview"></span>Light</button></div></div><div className="settings-card"><b>Accent color</b><div className="accent-options">{["Gold", "Blue", "Violet", "Emerald"].map((x) => <button key={x} className={"accent-" + x.toLowerCase() + (accent === x ? " chosen" : "")} onClick={() => setAccent(x)} aria-label={x}></button>)}</div><small>Selected: {accent}</small></div><div className="settings-card"><b>About NDY-OS</b><p>NDY-OS Virtual Desktop · Preview build · Web edition</p></div></section></div>;
}

function BrowserApp() {
  const [url, setUrl] = useState("https://www.google.com");
  const [submitted, setSubmitted] = useState("https://www.google.com");
  return <div className="browser-app"><form onSubmit={(e) => { e.preventDefault(); setSubmitted(url.startsWith("http") ? url : "https://" + url); }}><LockKeyhole size={14} /><input value={url} onChange={(e) => setUrl(e.target.value)} /><button>Go</button></form><div className="browser-placeholder"><Chrome size={42} /><h3>NDY Browser</h3><p>Enter a web address above to continue.</p><a href={submitted} target="_blank" rel="noreferrer">Open {submitted} in a new tab ↗</a></div></div>;
}

function NotepadApp() {
  const [value, setValue] = useState("Welcome to NDY-OS.\n\nThis is your virtual desktop workspace.\nStart writing something...");
  return <textarea className="notepad-app" value={value} onChange={(e) => setValue(e.target.value)} spellCheck="false" />;
}

export default function Home() {
  const [windows, setWindows] = useState([]);
  const [active, setActive] = useState(null);
  const [startOpen, setStartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [clock, setClock] = useState(getClock());
  const [date, setDate] = useState(getDate());
  const [context, setContext] = useState(null);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const supabase = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const tick = () => { setClock(getClock()); setDate(getDate()); };
    tick();
    const timer = setInterval(tick, 15000);
    supabase.current = getSupabase();
    if (supabase.current) {
      supabase.current.auth.getSession().then(({ data }) => setUser(data.session?.user || null));
      const { data: listener } = supabase.current.auth.onAuthStateChange((_event, session) => setUser(session?.user || null));
      return () => { clearInterval(timer); listener.subscription.unsubscribe(); };
    }
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function move(e) {
      if (!drag.current) return;
      const d = drag.current;
      setWindows((old) => old.map((w) => w.id === d.id ? { ...w, x: Math.max(0, d.x + e.clientX - d.mx), y: Math.max(0, d.y + e.clientY - d.my) } : w));
    }
    function up() { drag.current = null; }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, []);

  function openApp(id) {
    setStartOpen(false); setSearchOpen(false); setContext(null);
    const found = windows.find((w) => w.id === id);
    if (found) {
      setWindows((old) => old.map((w) => w.id === id ? { ...w, minimized: false } : w));
      setActive(id); return;
    }
    const app = APPS.find((a) => a.id === id);
    if (!app) return;
    const offset = windows.length * 24;
    setWindows((old) => [...old, { id, title: app.name, x: Math.max(35, 170 + offset), y: Math.max(35, 70 + offset), width: id === "kingmaim" ? 900 : id === "nickotine" ? 1040 : 780, height: id === "kingmaim" ? 650 : id === "nickotine" ? 760 : 560, minimized: false, maximized: false }]);
    setActive(id);
  }
  function closeWindow(id) { setWindows((old) => old.filter((w) => w.id !== id)); if (active === id) setActive(null); }
  function minimizeWindow(id) { setWindows((old) => old.map((w) => w.id === id ? { ...w, minimized: true } : w)); setActive(null); }
  function maximizeWindow(id) { setWindows((old) => old.map((w) => w.id === id ? { ...w, maximized: !w.maximized } : w)); setActive(id); }
  function beginDrag(e, w) {
    if (e.button !== 0 || w.maximized) return;
    drag.current = { id: w.id, mx: e.clientX, my: e.clientY, x: w.x, y: w.y };
    setActive(w.id);
  }
  async function handleAuth(e) {
    e.preventDefault();
    if (!supabase.current) { setAuthMessage("Add your Supabase project URL and anon key to the deployment environment first."); return; }
    setAuthBusy(true); setAuthMessage("");
    try {
      const result = authMode === "signin"
        ? await supabase.current.auth.signInWithPassword({ email, password })
        : await supabase.current.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.origin }
          });
      setAuthMessage(result.error?.message || (authMode === "signup" ? "Account created. Check your email if confirmation is enabled." : "Signed in."));
      if (!result.error && result.data?.session) setAuthOpen(false);
    } catch (error) {
      setAuthMessage(error?.message || "Authentication failed. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }
  function renderApp(id) {
    if (id === "kingmaim") return <KingMaimApp user={user} onSignIn={() => setAuthOpen(true)} />;
    if (id === "nickotine") return <NickotineSynth />;
    if (id === "explorer") return <ExplorerApp />;
    if (id === "settings") return <SettingsApp />;
    if (id === "browser") return <BrowserApp />;
    if (id === "notepad") return <NotepadApp />;
    if (id === "recycle") return <div className="empty-app"><Trash2 size={40} /><h3>Recycle Bin is empty</h3><p>Deleted items will appear here.</p></div>;
    if (id === "photos") return <div className="empty-app"><Image size={40} /><h3>Your photos, in one place</h3><p>Your virtual Pictures folder is ready for files.</p></div>;
    if (id === "music") return <div className="empty-app"><Music2 size={40} /><h3>Media Player</h3><p>Your music and videos will appear here.</p></div>;
    return null;
  }

  return (
    <main className="os-desktop" onContextMenu={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); setContext({ x: e.clientX, y: e.clientY }); } }} onClick={(e) => { if (e.target === e.currentTarget) { setStartOpen(false); setSearchOpen(false); setContext(null); } }}>
      <div className="wallpaper-orb orb-one"></div><div className="wallpaper-orb orb-two"></div><div className="wallpaper-grid"></div>
      <div className="desktop-brand"><span className="ndy-symbol"><Monitor size={16} /></span><span>NDY-OS</span><i>VIRTUAL DESKTOP</i></div>
      <div className="desktop-icons">
        {APPS.map((app) => <button className="desktop-icon" key={app.id} onClick={() => openApp(app.id)} title={"Double-click to open " + app.name}><AppIcon app={app} size={25} /><span>{app.name}</span></button>)}
      </div>
      <div className="desktop-windows">
        {windows.map((w) => !w.minimized && <section key={w.id} className={"os-window " + (active === w.id ? "window-active" : "") + (w.maximized ? " window-maximized" : "")} style={w.maximized ? {} : { left: w.x, top: w.y, width: "min(" + w.width + "px, calc(100vw - 40px))", height: "min(" + w.height + "px, calc(100dvh - 110px))" }} onMouseDown={() => setActive(w.id)}>
          <header className="window-titlebar" onPointerDown={(e) => beginDrag(e, w)}><div className="window-title"><AppIcon app={APPS.find((a) => a.id === w.id)} size={15} /><span>{w.title}</span></div><div className="window-controls"><button onClick={() => minimizeWindow(w.id)} aria-label="Minimize"><Minus size={14} /></button><button onClick={() => maximizeWindow(w.id)} aria-label="Maximize"><Square size={12} /></button><button className="window-close" onClick={() => closeWindow(w.id)} aria-label="Close"><X size={15} /></button></div></header>
          <div className="window-content">{renderApp(w.id)}</div>
        </section>)}
      </div>
      {context && <div className="desktop-context" style={{ left: context.x, top: context.y }} onClick={(e) => e.stopPropagation()}>{["View", "Sort by", "Refresh", "New folder", "Personalize"].map((x) => <button key={x} onClick={() => { setContext(null); if (x === "Personalize") openApp("settings"); }}>{x}</button>)}</div>}
      {searchOpen && <div className="search-panel"><div className="search-input"><Search size={17} /><input autoFocus placeholder="Search apps, settings and files" value={searchText} onChange={(e) => setSearchText(e.target.value)} /><button onClick={() => setSearchOpen(false)}><X size={16} /></button></div><small>TOP APPS</small>{APPS.filter((a) => a.name.toLowerCase().includes(searchText.toLowerCase())).map((a) => <button className="search-result" key={a.id} onClick={() => openApp(a.id)}><AppIcon app={a} size={20} /><span>{a.name}</span><ArrowUp size={13} /></button>)}</div>}
      {startOpen && <div className="start-panel"><div className="start-search" onClick={() => { setStartOpen(false); setSearchOpen(true); }}><Search size={16} /><span>Search for anything</span></div><div className="start-section-heading"><b>Pinned</b><button onClick={() => { setStartOpen(false); setSearchOpen(true); }}>All apps <ChevronDown size={13} /></button></div><div className="pinned-grid">{APPS.slice(0, 8).map((app) => <button key={app.id} onClick={() => openApp(app.id)}><AppIcon app={app} size={23} /><span>{app.name}</span></button>)}</div><div className="start-recommended"><b>Recommended</b><div><FileText size={18} /><span><strong>Welcome to NDY-OS</strong><small>Getting started · Recently added</small></span></div></div><div className="start-footer"><span><span className="user-avatar"><UserRound size={16} /></span> {user?.email || "NDY User"}</span><button title="Power options" onClick={() => setStartOpen(false)}><Power size={17} /></button></div></div>}
      <footer className="taskbar">
        <div className="taskbar-center">
          <button className={"taskbar-button start-button " + (startOpen ? "taskbar-selected" : "")} onClick={() => { setStartOpen(!startOpen); setSearchOpen(false); }} title="Start"><span className="ndy-start"><Grid2X2 size={19} /></span></button>
          <button className="taskbar-button" onClick={() => { setSearchOpen(!searchOpen); setStartOpen(false); }} title="Search"><Search size={19} /></button>
          <button className="taskbar-button" onClick={() => openApp("explorer")} title="File Explorer"><Folder size={20} className="task-folder" /></button>
          <button className="taskbar-button" onClick={() => openApp("browser")} title="NDY Browser"><Chrome size={20} /></button>
          {windows.filter((w) => w.id !== "explorer" && w.id !== "browser").map((w) => <button key={w.id} className={"taskbar-button task-open " + (active === w.id ? "taskbar-selected" : "")} onClick={() => { if (w.minimized) { setWindows((old) => old.map((x) => x.id === w.id ? { ...x, minimized: false } : x)); } setActive(w.id); }} title={w.title}><AppIcon app={APPS.find((a) => a.id === w.id)} size={18} /></button>)}
        </div>
        <div className="system-tray"><button className="tray-status" title="Network"><Wifi size={15} /><span className="tray-volume">◖</span></button><button className="tray-clock" onClick={() => setSearchOpen(!searchOpen)}><span>{clock}</span><small>{date}</small></button><button className="tray-notify" title="Notifications"><Bell size={15} /></button></div>
      </footer>
      {authOpen && <div className="auth-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAuthOpen(false); }}><form className="auth-dialog" onSubmit={handleAuth}><button type="button" className="auth-x" onClick={() => setAuthOpen(false)}><X size={17} /></button><span className="auth-logo"><Crown size={24} /></span><h2>{authMode === "signin" ? "Welcome back" : "Create your account"}</h2><p>Sign in to your KingMaim AI workspace.</p><label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label><label>Password<input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" /></label>{authMessage && <small className="auth-message">{authMessage}</small>}<button className="auth-submit" disabled={authBusy}>{authBusy ? "Please wait..." : authMode === "signin" ? "Sign in" : "Create account"}</button><button type="button" className="auth-switch" onClick={() => { setAuthMode(authMode === "signin" ? "signup" : "signin"); setAuthMessage(""); }}>{authMode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}</button></form></div>}
      <div className="desktop-watermark">NDY-OS <span>·</span> A new way to work</div>
    </main>
  );
}
