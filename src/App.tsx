import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  Clock3,
  MessageCircle,
  ImagePlus,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { supabase } from "./supabase";

type Task = {
  id: string;
  title: string;
  description: string;
  due_date: string;
  priority: "low" | "medium" | "high";
  completed: boolean;
  owner: string;
  workspace: string;
  image_url?: string;
  created_at?: string;
};

type ChatMessage = {
  id: string;
  sender: string;
  message: string;
  created_at: string;
};

const ACCESS_PIN = "208198";
const localTasksKey = "tourismtec_tasks";

const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function readLocalTasks(): Task[] {
  try {
    return JSON.parse(localStorage.getItem(localTasksKey) || "[]");
  } catch {
    return [];
  }
}

export default function App() {
  const [pin, setPin] = useState("");
  const [name, setName] = useState("");
  const [locked, setLocked] = useState(!sessionStorage.getItem("tt_session"));
  const [authError, setAuthError] = useState("");
  const [tasks, setTasks] = useState<Task[]>(readLocalTasks);
  const [view, setView] = useState("today");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(false);
  const [workspace, setWorkspace] = useState("مساحة توريزم تيك");
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState({
    title: "",
    description: "",
    due_date: dateKey(),
    priority: "medium" as Task["priority"],
    workspace: "مساحة توريزم تيك",
    image_url: "",
  });

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  };

  const persistTasks = (next: Task[]) => {
    setTasks(next);
    localStorage.setItem(localTasksKey, JSON.stringify(next));
  };

  useEffect(() => {
    const savedName = localStorage.getItem("tt_name");
    if (savedName) setName(savedName);
  }, []);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | undefined;
    const load = async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        setTasks(data as Task[]);
        setOnline(true);
      } else {
        setOnline(false);
      }
    };
    load();
    channel = supabase
      .channel("tasks-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, load)
      .subscribe();
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const loadMessages = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(200);
      if (!error && data) setChatMessages(data as ChatMessage[]);
    };
    loadMessages();
    const channel = supabase
      .channel("messages-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        setChatMessages((current) => [...current, payload.new as ChatMessage]);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const sendChatMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = chatMessage.trim();
    if (!text) return;
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      sender: name,
      message: text,
      created_at: new Date().toISOString(),
    };
    setChatMessages((current) => [...current, message]);
    setChatMessage("");
    await supabase.from("messages").insert(message);
  };

  const unlock = (event: React.FormEvent) => {
    event.preventDefault();
    if (pin !== ACCESS_PIN) {
      setAuthError("الرمز السري غير صحيح");
      return;
    }
    if (!name.trim()) {
      setAuthError("يرجى كتابة اسمك");
      return;
    }
    localStorage.setItem("tt_name", name.trim());
    sessionStorage.setItem("tt_session", "1");
    setLocked(false);
  };

  const createTask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.title.trim()) return;
    const task: Task = {
      id: crypto.randomUUID(),
      title: draft.title.trim(),
      description: draft.description.trim(),
      due_date: draft.due_date,
      priority: draft.priority,
      completed: false,
      owner: name,
      workspace: draft.workspace,
      image_url: draft.image_url,
      created_at: new Date().toISOString(),
    };
    persistTasks([task, ...tasks]);
    setModal(false);
    setDraft({ title: "", description: "", due_date: dateKey(), priority: "medium", workspace, image_url: "" });
    notify("تمت إضافة المهمة");
    const { error } = await supabase.from("tasks").insert(task);
    if (error) setOnline(false);
  };

  const toggleTask = async (task: Task) => {
    const next = tasks.map((item) => item.id === task.id ? { ...item, completed: !item.completed } : item);
    persistTasks(next);
    await supabase.from("tasks").update({ completed: !task.completed }).eq("id", task.id);
    if (!task.completed) notify("مهمة رائعة! تم الإنجاز");
  };

  const deleteTask = async (task: Task) => {
    persistTasks(tasks.filter((item) => item.id !== task.id));
    await supabase.from("tasks").delete().eq("id", task.id);
  };

  const handleImage = (file?: File) => {
    if (!file) return;
    if (file.size > 1_500_000) {
      notify("الصورة كبيرة جداً، الحد 1.5 ميجابايت");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setDraft((value) => ({ ...value, image_url: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const filtered = useMemo(() => {
    const today = dateKey();
    return tasks.filter((task) => {
      const matchesSearch = `${task.title} ${task.description} ${task.owner}`.includes(query);
      const matchesWorkspace = task.workspace === workspace;
      if (view === "today") return matchesSearch && matchesWorkspace && task.due_date === today;
      if (view === "upcoming") return matchesSearch && matchesWorkspace && task.due_date > today;
      if (view === "completed") return matchesSearch && matchesWorkspace && task.completed;
      return matchesSearch && matchesWorkspace;
    });
  }, [tasks, view, query, workspace]);

  const stats = useMemo(() => {
    const workspaceTasks = tasks.filter((task) => task.workspace === workspace);
    return {
      today: workspaceTasks.filter((task) => task.due_date === dateKey()).length,
      completed: workspaceTasks.filter((task) => task.completed).length,
      total: workspaceTasks.length,
      team: new Set(workspaceTasks.map((task) => task.owner)).size,
    };
  }, [tasks, workspace]);

  if (locked) {
    return (
      <main className="lock-screen">
        <div className="lock-orb orb-one" />
        <div className="lock-orb orb-two" />
        <form className="lock-card" onSubmit={unlock}>
          <img src="/TourismTecLogo300.png" alt="TourismTec" className="lock-logo" />
          <div className="lock-heading">
            <span>مساحة عمل جماعية</span>
            <h1>مرحباً بك في توريزم تيك</h1>
          </div>
          <label>
            الاسم
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="اكتب اسمك الكامل" autoFocus />
          </label>
          <label>
            الرمز السري
            <input value={pin} onChange={(event) => setPin(event.target.value)} placeholder="••••••" type="password" inputMode="numeric" />
          </label>
          {authError && <p className="auth-error">{authError}</p>}
          <button className="primary-btn" type="submit">دخول إلى مساحة العمل <ChevronLeft size={18} /></button>
        </form>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <img src="/TourismTecLogo300.png" alt="" />
          <div><strong>TourismTec</strong><span>Workspace</span></div>
        </div>
        <nav>
          <button className={view === "dashboard" ? "active" : ""} onClick={() => setView("dashboard")}><LayoutDashboard size={19} /><span>نظرة عامة</span></button>
          <button className={view === "today" ? "active" : ""} onClick={() => setView("today")}><CalendarDays size={19} /><span>مهام اليوم</span></button>
          <button className={view === "upcoming" ? "active" : ""} onClick={() => setView("upcoming")}><Clock3 size={19} /><span>المهام القادمة</span></button>
          <button className={view === "completed" ? "active" : ""} onClick={() => setView("completed")}><Sparkles size={19} /><span>الإنجازات</span></button>
          <button className={chatOpen ? "active" : ""} onClick={() => setChatOpen(true)}><MessageCircle size={19} /><span>دردشة الفريق</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="team-card">
            <div className="team-icon"><Users size={18} /></div>
            <div><strong>{workspace}</strong><span>{stats.team} أعضاء نشطين</span></div>
          </div>
          <button className="profile">
            <div className="avatar">{name.charAt(0)}</div>
            <div><strong>{name}</strong><span className={online ? "online" : "offline"}>{online ? "متصل" : "وضع آمن"}</span></div>
            <Settings size={17} />
          </button>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p>مساحة العمل</p>
            <h1>{view === "today" ? "مهام اليوم" : view === "upcoming" ? "المهام المستقبلية" : view === "completed" ? "الإنجازات" : "نظرة عامة"}</h1>
          </div>
          <div className="top-actions">
            <label className="search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="بحث في المهام..." /></label>
            <button className="add-btn" onClick={() => setModal(true)}><Plus size={19} /> مهمة جديدة</button>
          </div>
        </header>

        <div className="content">
          {view === "dashboard" && (
            <div className="stats">
              <article><span>مهام اليوم</span><strong>{stats.today}</strong><div className="mini-progress"><i style={{ width: "72%" }} /></div></article>
              <article><span>المهام المنجزة</span><strong>{stats.completed}</strong><div className="mini-progress orange"><i style={{ width: `${stats.total ? (stats.completed / stats.total) * 100 : 0}%` }} /></div></article>
              <article><span>إجمالي المهام</span><strong>{stats.total}</strong><div className="mini-progress blue"><i style={{ width: "58%" }} /></div></article>
            </div>
          )}

          <div className="section-head">
            <div><h2>{view === "completed" ? "إنجازات الفريق" : "قائمة المهام"}</h2><span>{filtered.length} مهمة</span></div>
            <button className="icon-btn" onClick={() => setModal(true)}><Plus size={18} /></button>
          </div>

          <div className="task-list">
            {filtered.map((task) => (
              <article className={`task-card ${task.completed ? "done" : ""}`} key={task.id}>
                <button className="check" onClick={() => toggleTask(task)} aria-label="إنهاء المهمة">{task.completed && <Check size={15} />}</button>
                <div className="task-info">
                  <div className="task-title-row"><h3>{task.title}</h3><span className={`priority ${task.priority}`}>{task.priority === "high" ? "عاجل" : task.priority === "medium" ? "متوسط" : "عادي"}</span></div>
                  {task.description && <p>{task.description}</p>}
                  {task.image_url && <img className="task-image" src={task.image_url} alt="" />}
                  <div className="meta"><span><CalendarDays size={14} /> {task.due_date}</span><span className="owner-dot">{task.owner.charAt(0)}</span><span>{task.owner}</span></div>
                </div>
                <button className="delete-btn" onClick={() => deleteTask(task)}><Trash2 size={16} /></button>
              </article>
            ))}
            {!filtered.length && (
              <div className="empty-state"><div><Check size={28} /></div><h3>لا توجد مهام هنا</h3><p>أنت جاهز للبدء أو تم إنجاز كل المهام</p><button onClick={() => setModal(true)}>إضافة مهمة</button></div>
            )}
          </div>
        </div>
      </section>

      {modal && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setModal(false)}>
          <form className="task-modal" onSubmit={createTask}>
            <div className="modal-head"><div><span>مهمة جديدة</span><h2>ما الذي تريد إنجازه؟</h2></div><button type="button" onClick={() => setModal(false)}><X size={20} /></button></div>
            <label>عنوان المهمة<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="مثال: تجهيز عرض السياحة..." autoFocus /></label>
            <label>تفاصيل المهمة<textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="أضف ملاحظات أو تعليمات..." /></label>
            <div className="form-grid">
              <label>تاريخ التنفيذ<input type="date" value={draft.due_date} onChange={(event) => setDraft({ ...draft, due_date: event.target.value })} /></label>
              <label>الأولوية<select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value as Task["priority"] })}><option value="low">عادي</option><option value="medium">متوسط</option><option value="high">عاجل</option></select></label>
            </div>
            <label>مساحة العمل<select value={draft.workspace} onChange={(event) => setDraft({ ...draft, workspace: event.target.value })}><option>مساحة توريزم تيك</option><option>التسويق والمبيعات</option><option>العمليات والحجوزات</option></select></label>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(event) => handleImage(event.target.files?.[0])} />
            <button type="button" className="image-picker" onClick={() => fileRef.current?.click()}>{draft.image_url ? <img src={draft.image_url} alt="" /> : <><ImagePlus size={20} /><span>إضافة صورة للمهمة</span></>}</button>
            <button className="primary-btn" type="submit">إضافة المهمة <Plus size={18} /></button>
          </form>
        </div>
      )}
      {toast && <div className="toast"><Check size={17} />{toast}</div>}
      {chatOpen && (
        <aside className="chat-panel">
          <div className="chat-head">
            <div><span>متصل بالفريق</span><h2>دردشة العمل</h2></div>
            <button onClick={() => setChatOpen(false)}><X size={18} /></button>
          </div>
          <div className="chat-messages">
            {chatMessages.map((item) => (
              <article className={item.sender === name ? "mine" : ""} key={item.id}>
                <div className="chat-avatar">{item.sender.charAt(0)}</div>
                <div><strong>{item.sender}</strong><p>{item.message}</p></div>
              </article>
            ))}
            {!chatMessages.length && <p className="chat-empty">ابدأ محادثة مع فريق العمل</p>}
          </div>
          <form className="chat-form" onSubmit={sendChatMessage}>
            <input value={chatMessage} onChange={(event) => setChatMessage(event.target.value)} placeholder="اكتب رسالة..." />
            <button type="submit"><ChevronLeft size={18} /></button>
          </form>
        </aside>
      )}
    </main>
  );
}
