"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, Check, ChevronDown, CircleHelp, Command, Crown, LogOut, Menu, MessageSquarePlus, Paperclip, PanelLeftClose, PanelLeftOpen, Settings2, Sparkles, UserRound, X } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const MODEL = "perplexity/sonar-pro";
const starterPrompts = [
  { title: "Explain something", prompt: "Explain a difficult topic in simple, clear language." },
  { title: "Help me create", prompt: "Help me brainstorm and build a creative project." },
  { title: "Write something", prompt: "Help me write something polished and engaging." },
  { title: "Solve a problem", prompt: "Help me think through a problem step by step." },
];

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key) : null;
}

function responseText(response) {
  if (typeof response === "string") return response;
  const content = response?.message?.content ?? response?.content ?? response?.text;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((part) => part.text ?? "").join("\n");
  return "I received a response, but couldn't read its text. Please try again.";
}

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [puterReady, setPuterReady] = useState(false);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [conversationId, setConversationId] = useState(null);
  const [history, setHistory] = useState([]);
  const [notice, setNotice] = useState("");
  const bottomRef = useRef(null);
  const supabase = useRef(null);

  useEffect(() => {
    supabase.current = getSupabase();
    if (!supabase.current) {
      setNotice("Add your Supabase URL and anon key to .env.local to enable accounts and saved chats.");
      return;
    }
    supabase.current.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: listener } = supabase.current.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (!user || !supabase.current) return;
    loadHistory();
  }, [user]);

  async function loadHistory() {
    const { data, error } = await supabase.current
      .from("conversations").select("id,title,updated_at")
      .order("updated_at", { ascending: false }).limit(30);
    if (!error) setHistory(data ?? []);
  }

  async function openConversation(id) {
    if (!supabase.current || !user) return;
    const { data, error } = await supabase.current
      .from("messages").select("id,role,content,created_at")
      .eq("conversation_id", id).order("created_at", { ascending: true });
    if (error) {
      setNotice("Couldn't load that conversation. Check that the Supabase SQL setup has been run.");
      return;
    }
    setConversationId(id);
    setMessages((data ?? []).map((item) => ({ role: item.role, content: item.content })));
  }

  function newChat() {
    setMessages([]);
    setConversationId(null);
    setInput("");
  }

  async function saveMessage(id, role, content) {
    if (!supabase.current || !user || !id) return;
    const { error } = await supabase.current.from("messages").insert({
      conversation_id: id, user_id: user.id, role, content,
    });
    if (error) setNotice("Your reply worked, but saving failed. Check the Supabase SQL setup.");
  }

  async function ensureConversation(firstMessage) {
    if (conversationId) return conversationId;
    if (!supabase.current || !user) return null;
    const title = firstMessage.slice(0,  sixty = 60);
    const { data, error } = await supabase.current.from("conversations")
      .insert({ user_id: user.id, title }).select("id").single();
    if (error) {
      setNotice("Chat is working, but couldn't create a saved conversation. Run the Supabase SQL setup.");
      return null;
    }
    setConversationId(data.id);
    return data.id;
  }

  async function sendMessage(text = input) {
    const prompt = text.trim();
    if (!prompt || busy) return;
    setInput("");
    setNotice("");
    const userMessage = { role: "user", content: prompt };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setBusy(true);

    try {
      const { puter } = await import("@heyputer/puter.js");
      setPuterReady(true);
      const transcript = nextMessages.map((item) => ({
        role: item.role,
        content: item.content,
      }));
      const answer = await puter.ai.chat(transcript, { model: MODEL });
      const content = responseText(answer);
      setMessages((current) => [...current, { role: "assistant", content }]);

      const id = await ensureConversation(prompt);
      if (id) {
        await saveMessage(id, "user", prompt);
        await saveMessage(id, "assistant", content);
        await loadHistory();
      }
    } catch (error) {
      setMessages((current) => [...current, {
        role: "assistant",
        content: "I couldn't reach the AI service. Please check your connection and try again. If this is your first time, make sure Puter.js can open its sign-in prompt.",
      }]);
      setNotice(error?.message || "Puter.js couldn't complete the request.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAuth(event) {
    event.preventDefault();
    if (!supabase.current) return;
    setAuthBusy(true);
    setAuthMessage("");
    const action = authMode === "signin"
      ? supabase.current.auth.signInWithPassword({ email, password })
      : supabase.current.auth.signUp({ email, password });
    const { error } = await action;
    setAuthMessage(error?.message ?? (authMode === "signup" ? "Account created. Check your email if confirmation is enabled." : "Signed in."));
    setAuthBusy(false);
    if (!error && authMode === "signin") setAuthOpen(false);
  }

  async function signOut() {
    await supabase.current?.auth.signOut();
    setUser(null);
    setHistory([]);
    newChat();
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
        <div className="brand-row">
          <div className="brand-mark"><Crown size={19} strokeWidth={2.2} /></div>
          {sidebarOpen && <span className="brand-name">KingMaim <b>AI</b></span>}
          <button className="icon-button sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle sidebar">
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
        </div>

        <button className="new-chat-button" onClick={newChat} title="New chat">
          <MessageSquarePlus size={18} /> {sidebarOpen && <span>New chat</span>}
          {sidebarOpen && <span className="shortcut">⌘ K</span>}
        </button>

        {sidebarOpen && (
          <>
            <div className="sidebar-label">YOUR WORKSPACE</div>
            <div className="history-list">
              {history.length ? history.map((item) => (
                <button key={item.id} className={`history-item ${conversationId === item.id ? "selected" : ""}`} onClick={() => openConversation(item.id)}>
                  <MessageSquarePlus size={15} /><span>{item.title}</span>
                </button>
              )) : <p className="empty-history">Your saved conversations will appear here.</p>}
            </div>
            <div className="sidebar-bottom">
              <div className="plan-card">
                <div className="plan-icon"><Sparkles size={16} /></div>
                <div><strong>KingMaim AI</strong><small>Your ideas, amplified.</small></div>
              </div>
              <button className="account-button" onClick={() => user ? signOut() : setAuthOpen(true)}>
                <div className="avatar"><UserRound size={16} /></div>
                <span>{user ? user.email : "Sign in / Create account"}</span>
                {user ? <LogOut size={15} /> : <ChevronDown size={15} />}
              </button>
            </div>
          </>
        )}
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && <button className="icon-button" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar"><Menu size={19} /></button>}
            <span className="mobile-brand"><Crown size={17} /> KingMaim AI</span>
            <button className="model-pill"><span className="status-dot" /> Sonar Pro <ChevronDown size={14} /></button>
          </div>
          <div className="topbar-right">
            <span className="connection-label">{puterReady ? "AI ready" : "AI workspace"}</span>
            <button className="icon-button" onClick={() => setAuthOpen(true)} aria-label="Account settings"><Settings2 size={18} /></button>
          </div>
        </header>

        <div className="chat-scroll">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-orb"><Crown size={29} /></div>
              <div className="eyebrow"><Sparkles size={13} /> YOUR AI, YOUR WORKSPACE</div>
              <h1>What can we<br /><span>make possible?</span></h1>
              <p className="welcome-copy">Ask anything. Explore ideas. Get things done.<br />Welcome to KingMaim AI.</p>
              <div className="prompt-grid">
                {starterPrompts.map((item) => (
                  <button key={item.title} className="prompt-card" onClick={() => sendMessage(item.prompt)}>
                    <span>{item.title}</span><ArrowUp size={16} />
                    <small>{item.prompt}</small>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((message, index) => (
                <article key={index} className={`message message-${message.role}`}>
                  <div className="message-avatar">{message.role === "assistant" ? <Crown size={16} /> : <UserRound size={16} />}</div>
                  <div className="message-body">
                    <div className="message-author">{message.role === "assistant" ? "KingMaim AI" : "You"}</div>
                    <div className="message-content">{message.content}</div>
                  </div>
                </article>
              ))}
              {busy && <div className="typing"><span /><span /><span /> <small>KingMaim is thinking</small></div>}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="composer-wrap">
          {notice && <div className="notice"><CircleHelp size={14} /> {notice} <button onClick={() => setNotice("")}><X size={13} /></button></div>}
          <form className="composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); }
            }} placeholder="Message KingMaim AI..." rows={1} aria-label="Message KingMaim AI" />
            <div className="composer-tools">
              <div className="composer-hint"><Paperclip size={15} /><span>AI can make mistakes. Verify important information.</span></div>
              <button className="send-button" type="submit" disabled={!input.trim() || busy} aria-label="Send message">
                {busy ? <span className="send-spinner" /> : <ArrowUp size={19} />}
              </button>
            </div>
          </form>
          <div className="footer-note">Powered by Puter.js <span>·</span> Built for big ideas</div>
        </div>
      </section>

      {authOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthOpen(false); }}>
          <form className="auth-modal" onSubmit={handleAuth}>
            <button type="button" className="modal-close icon-button" onClick={() => setAuthOpen(false)}><X size={18} /></button>
            <div className="welcome-orb small-orb"><Crown size={22} /></div>
            <h2>{authMode === "signin" ? "Welcome back" : "Create your account"}</h2>
            <p>Sign in to keep your KingMaim AI conversations saved.</p>
            <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" /></label>
            <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} placeholder="At least 6 characters" /></label>
            {authMessage && <div className="auth-message">{authMessage}</div>}
            <button className="auth-submit" disabled={authBusy}>{authBusy ? "Please wait..." : authMode === "signin" ? "Sign in" : "Create account"}</button>
            <button type="button" className="auth-switch" onClick={() => { setAuthMode(authMode === "signin" ? "signup" : "signin"); setAuthMessage(""); }}>
              {authMode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
