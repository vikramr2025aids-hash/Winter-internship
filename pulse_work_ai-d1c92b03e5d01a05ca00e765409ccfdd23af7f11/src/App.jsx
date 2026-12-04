import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bell,
  BarChart3,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  Command,
  ClipboardList,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { z } from "zod";
import AuthScreen from "./AuthScreen.jsx";
import { authRequest } from "./auth.js";

const quoteSchema = z.object({
  id: z.number(),
  quote: z.string().trim().min(1).max(500),
  author: z.string().trim().min(1).max(100),
}).strict();

const createTaskSchema = (projectNames) =>
  z
    .object({
    title: z
      .string()
      .trim()
      .min(3, "Add a title with at least 3 characters.")
      .max(80, "Keep the title under 80 characters."),
    description: z
      .string()
      .trim()
      .max(280, "Keep the description under 280 characters."),
    assignee: z
      .string()
      .min(1, "Choose a teammate for this task.")
      .refine((value) => people.some((person) => person.name === value), "Choose a valid teammate."),
    project: z
      .string()
      .min(1, "Choose a project for this task.")
      .refine((value) => projectNames.includes(value), "Choose an existing project."),
    priority: z.enum(["Low", "Medium", "High"]),
    dueDate: z.string().refine(
      (value) => {
        if (!value) return true;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const [year, month, day] = value.split("-").map(Number);
        const date = new Date(year, month - 1, day);
        return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
      },
      "Enter a valid due date.",
    ),
    })
    .strict();

const people = [
  { name: "Olivia Rhye", initials: "OR", color: "lilac" },
  { name: "Phoenix Baker", initials: "PB", color: "peach" },
  { name: "Lana Steiner", initials: "LS", color: "blue" },
  { name: "Demi Wilkinson", initials: "DW", color: "mint" },
];

const initialProjects = [
  { name: "Product design", color: "purple" },
  { name: "Engineering", color: "orange" },
  { name: "Marketing", color: "green" },
  { name: "Research", color: "blue" },
];

const localDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const dateInDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateString(date);
};

const initialTasks = [
  {
    id: 1,
    title: "Finalize Q3 product roadmap",
    description: "Align on the launch milestones and share the updated timeline with the team.",
    project: "Product design",
    assignee: people[0],
    priority: "High",
    dueDate: dateInDays(3),
    status: "In progress",
  },
  {
    id: 2,
    title: "Review customer interview notes",
    description: "Pull out recurring themes from this week's customer conversations.",
    project: "Research",
    assignee: people[1],
    priority: "Medium",
    dueDate: dateInDays(4),
    status: "In progress",
  },
  {
    id: 3,
    title: "Update onboarding flow",
    description: "Add the new workspace invitation step to the onboarding prototype.",
    project: "Product design",
    assignee: people[2],
    priority: "Low",
    dueDate: dateInDays(5),
    status: "To do",
  },
  {
    id: 4,
    title: "Prepare sprint planning",
    description: "Collect tickets and confirm estimates ahead of Monday's planning session.",
    project: "Engineering",
    assignee: people[3],
    priority: "Medium",
    dueDate: dateInDays(6),
    status: "To do",
  },
];

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Tasks", icon: ClipboardList },
  { label: "My tasks", icon: ListTodo, count: "8" },
  { label: "Analytics", icon: BarChart3 },
  { label: "Settings", icon: Settings2 },
  { label: "Projects", icon: FolderKanban },
  { label: "Team", icon: Users },
  { label: "Documents", icon: FileText },
];

function Avatar({ person, small = false }) {
  return (
    <span
      className={`avatar avatar-${person.color}${small ? " avatar-small" : ""}`}
      aria-label={person.name}
      title={person.name}
    >
      {person.initials}
    </span>
  );
}

function SystemStatusBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  const [checkedAt, setCheckedAt] = useState(new Date());
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const updateStatus = () => {
      setOnline(navigator.onLine);
      setCheckedAt(new Date());
    };
    const refreshTime = window.setInterval(() => setCheckedAt(new Date()), 30_000);
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.clearInterval(refreshTime);
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`system-banner${online ? "" : " system-banner-offline"}`} role="status">
      {online ? <ShieldCheck size={16} /> : <Activity size={16} />}
      <span className="system-banner-copy">
        <strong>{online ? "All systems operational" : "You're offline"}</strong>
        <span>
          {online
            ? ` Workspace is secure · Checked at ${checkedAt.toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              })}`
            : " Changes will be available when your connection returns."}
        </span>
      </span>
      <button
        className="icon-button banner-dismiss"
        type="button"
        aria-label="Dismiss system status"
        onClick={() => setVisible(false)}
      >
        <X size={15} />
      </button>
    </div>
  );
}

function Sidebar({
  activePage,
  onNavigate,
  open,
  onClose,
  projects,
  myTaskCount,
  selectedProject,
  onSelectProject,
  workspace,
  workspaceMenuOpen,
  onToggleWorkspaceMenu,
  onSetWorkspace,
  onAddProject,
  onUpgrade,
  onHelp,
  onProfile,
  currentUser,
}) {
  return (
    <>
      {open && <button className="mobile-scrim" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`sidebar${open ? " sidebar-open" : ""}`}>
        <a className="brand" href="#" aria-label="PulseWorks AI home" onClick={(event) => { event.preventDefault(); onNavigate("Overview"); }}>
          <span className="brand-mark"><Activity size={20} strokeWidth={2.5} /></span>
          <span>pulseworks<span className="brand-ai"> AI</span></span>
        </a>

        <div className="workspace-wrap">
          <button className="workspace-switcher" type="button" aria-expanded={workspaceMenuOpen} onClick={onToggleWorkspaceMenu}>
            <span className="workspace-icon">{workspace[0]}</span>
            <span className="workspace-name">
              <strong>{workspace}</strong>
              <small>Free workspace</small>
            </span>
            <ChevronDown size={16} />
          </button>
          {workspaceMenuOpen && (
            <div className="sidebar-popover workspace-menu">
              <div className="workspace-current"><span className="workspace-icon">{workspace[0]}</span><span><strong>{workspace}</strong><small>Current workspace</small></span><Check size={14} /></div>
              <button className="popover-option" type="button" onClick={() => { onSetWorkspace(workspace); onNavigate("Settings"); }}>Workspace settings <ArrowRight size={14} /></button>
            </div>
          )}
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ label, icon: Icon, count }) => (
            <button
              className={`nav-item${activePage === label ? " nav-item-active" : ""}`}
              key={label}
              aria-current={activePage === label ? "page" : undefined}
              onClick={() => {
                onNavigate(label);
                onClose();
              }}
              type="button"
            >
              <Icon size={18} />
              <span>{label}</span>
              {count && <span className="nav-count">{label === "My tasks" ? myTaskCount : count}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-section-heading">
          <span className="sidebar-label">YOUR PROJECTS</span>
          <button className="icon-button sidebar-add" aria-label="Add project" type="button" onClick={onAddProject}>
            <Plus size={16} />
          </button>
        </div>
        {projects.map((project) => (
          <button
            className={`project-link${selectedProject === project.name ? " project-link-active" : ""}`}
            key={project.name}
            type="button"
            onClick={() => {
              onSelectProject(project.name);
              onClose();
            }}
          >
            <span className={`project-dot dot-${project.color}`} />{project.name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="storage-card">
            <div className="storage-heading"><span>Storage</span><span>68%</span></div>
            <div className="storage-track"><span /></div>
            <p>6.8 GB of 10 GB used</p>
            <button type="button" onClick={onUpgrade}>Upgrade plan <ArrowRight size={14} /></button>
          </div>
          <button className="nav-item utility-item" type="button" onClick={onHelp}><CircleHelp size={18} /><span>Help & support</span></button>
          <button className="profile-button" type="button" onClick={onProfile}>
            <Avatar person={currentUser} />
            <span className="profile-info"><strong>{currentUser.name}</strong><small>{currentUser.email}</small></span>
            <MoreHorizontal size={19} />
          </button>
        </div>
      </aside>
    </>
  );
}

function TaskCard({ task, onToggle, onDuplicate, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [summaryState, setSummaryState] = useState({ loading: false, summary: "", error: "" });

  const summarizeTask = async () => {
    setSummaryState({ loading: true, summary: "", error: "" });
    try {
      const result = await authRequest("/ai/summarize", {
        method: "POST",
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          project: task.project,
          priority: task.priority,
          status: task.status,
          dueDate: task.dueDate,
        }),
      });
      setSummaryState({ loading: false, summary: result.summary, error: "" });
    } catch (error) {
      setSummaryState({
        loading: false,
        summary: "",
        error: error.status === 429
          ? "AI rate limit reached. Please try again later."
          : error.message || "Unable to summarize this task.",
      });
    }
  };

  return (
    <article className={`task-card${task.status === "Complete" ? " task-card-complete" : ""}`}>
      <button
        className={`task-check${task.status === "Complete" ? " task-check-done" : ""}`}
        type="button"
        aria-label={task.status === "Complete" ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
        onClick={() => onToggle(task.id)}
      >
        {task.status === "Complete" && <Check size={14} />}
      </button>
      <div className="task-main">
        <div className="task-title-row">
          <h3>{task.title}</h3>
          <div className="task-menu-wrap">
            <button
              type="button"
              className="icon-button task-more"
              aria-label={`More options for ${task.title}`}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MoreHorizontal size={18} />
            </button>
            {menuOpen && (
              <div className="task-menu">
                <button type="button" onClick={() => { summarizeTask(); setMenuOpen(false); }} disabled={summaryState.loading}>
                  <Sparkles size={12} /> {summaryState.loading ? "Summarizing..." : "Summarize with AI"}
                </button>
                <button type="button" onClick={() => { onDuplicate(task); setMenuOpen(false); }}>Duplicate task</button>
                <button className="menu-danger" type="button" onClick={() => onDelete(task.id)}>Delete task</button>
              </div>
            )}
          </div>
        </div>
        <p className="task-description">{task.description}</p>
        {(summaryState.summary || summaryState.error || summaryState.loading) && (
          <div className={`task-ai-summary${summaryState.error ? " task-ai-summary-error" : ""}`} role="status">
            <Sparkles size={13} />
            <span>{summaryState.loading ? "Generating a concise summary..." : summaryState.error || summaryState.summary}</span>
          </div>
        )}
        <div className="task-meta">
          <span className="project-tag"><span className={`project-dot ${task.project === "Engineering" ? "dot-orange" : task.project === "Research" ? "dot-green" : "dot-purple"}`} />{task.project}</span>
          <span className={`priority priority-${task.priority.toLowerCase()}`}>
            {task.priority === "High" ? <ArrowUp size={13} /> : task.priority === "Low" ? <ArrowDown size={13} /> : <span className="priority-dash" />}
            {task.priority}
          </span>
          <span className="task-due"><CalendarDays size={14} />{new Date(`${task.dueDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
          <span className={`task-status status-${task.status.toLowerCase().replace(" ", "-")}`}><span />{task.status}</span>
          <span className="task-assignee"><Avatar person={task.assignee} small />{task.assignee.name.split(" ")[0]}</span>
        </div>
      </div>
    </article>
  );
}

function TaskForm({ onClose, onCreate, projects, initialProject, defaultPriority }) {
  const [values, setValues] = useState({
    title: "",
    description: "",
    assignee: "",
    project: initialProject || projects[0]?.name || "",
    priority: defaultPriority,
    dueDate: "",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const update = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setSubmitError("");
  };

  const submit = (event) => {
    event.preventDefault();
    const result = createTaskSchema(projects.map((project) => project.name)).safeParse(values);
    if (!result.success) {
      setErrors(result.error.flatten().fieldErrors);
      return;
    }

    const assignee = people.find((person) => person.name === result.data.assignee);
    if (!assignee) {
      setSubmitError("That teammate is no longer available. Please choose another.");
      return;
    }
    onCreate({
      ...result.data,
      id: Date.now(),
      assignee,
      dueDate: result.data.dueDate || localDateString(new Date()),
      status: "To do",
    });
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="create-task-title">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow"><Sparkles size={14} /> NEW TASK</span>
            <h2 id="create-task-title">Create a task</h2>
            <p>Give your team a clear next step.</p>
          </div>
          <button className="icon-button modal-close" type="button" aria-label="Close form" onClick={onClose}><X size={19} /></button>
        </div>
        <form className="task-form" onSubmit={submit} noValidate>
          <label className="form-field">
            <span>Task name <span className="required">*</span></span>
            <input autoFocus name="title" value={values.title} onChange={update} placeholder="e.g. Share launch plan with the team" aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "title-error" : undefined} />
            {errors.title && <small className="field-error" id="title-error">{errors.title[0]}</small>}
          </label>
          <label className="form-field">
            <span>Description <span className="optional">(optional)</span></span>
            <textarea name="description" rows="3" value={values.description} onChange={update} placeholder="Add context, links, or details..." aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "description-error" : undefined} />
            {errors.description && <small className="field-error" id="description-error">{errors.description[0]}</small>}
          </label>
          <div className="form-row">
            <label className="form-field">
              <span>Assignee <span className="required">*</span></span>
              <select name="assignee" value={values.assignee} onChange={update} aria-invalid={Boolean(errors.assignee)} aria-describedby={errors.assignee ? "assignee-error" : undefined}>
                <option value="">Select a teammate</option>
                {people.map((person) => <option value={person.name} key={person.name}>{person.name}</option>)}
              </select>
              {errors.assignee && <small className="field-error" id="assignee-error">{errors.assignee[0]}</small>}
            </label>
            <label className="form-field">
              <span>Project <span className="required">*</span></span>
              <select name="project" value={values.project} onChange={update} aria-invalid={Boolean(errors.project)} aria-describedby={errors.project ? "project-error" : undefined}>
                {projects.map((project) => <option value={project.name} key={project.name}>{project.name}</option>)}
              </select>
              {errors.project && <small className="field-error" id="project-error">{errors.project[0]}</small>}
            </label>
          </div>
          <div className="form-row">
            <label className="form-field">
              <span>Priority</span>
              <select name="priority" value={values.priority} onChange={update}>
                <option>Low</option><option>Medium</option><option>High</option>
              </select>
            </label>
          </div>
          <label className="form-field">
            <span>Due date <span className="optional">(optional)</span></span>
            <input type="date" name="dueDate" value={values.dueDate} onChange={update} aria-invalid={Boolean(errors.dueDate)} aria-describedby={errors.dueDate ? "due-date-error" : undefined} />
            {errors.dueDate && <small className="field-error" id="due-date-error">{errors.dueDate[0]}</small>}
          </label>
          {submitError && <p className="form-submit-error" role="alert">{submitError}</p>}
          <div className="form-footer">
            <span><ShieldCheck size={14} /> Validated securely in your browser</span>
            <div>
              <button className="button button-secondary" type="button" onClick={onClose}>Cancel</button>
              <button className="button button-primary" type="submit"><Plus size={16} /> Create task</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

function ProjectForm({ onClose, onCreate, existingProjects }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const result = z.object({
      name: z
        .string()
        .trim()
        .min(2, "Project name must be at least 2 characters.")
        .max(40, "Project name must be under 40 characters.")
        .refine((value) => !existingProjects.some((project) => project.name.toLowerCase() === value.toLowerCase()), "A project with this name already exists."),
    }).strict().safeParse({ name });
    if (!result.success) {
      setError(result.error.issues[0]?.message || "Enter a valid project name.");
      return;
    }
    onCreate(result.data.name);
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="task-modal project-modal" role="dialog" aria-modal="true" aria-labelledby="create-project-title">
        <div className="modal-header">
          <div><span className="modal-eyebrow"><FolderKanban size={14} /> WORKSPACE</span><h2 id="create-project-title">Create a project</h2><p>Give your team a place to organize related tasks.</p></div>
          <button className="icon-button modal-close" type="button" aria-label="Close form" onClick={onClose}><X size={19} /></button>
        </div>
        <form className="task-form" onSubmit={submit} noValidate>
          <label className="form-field">
            <span>Project name <span className="required">*</span></span>
            <input autoFocus value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="e.g. Customer research" aria-invalid={Boolean(error)} aria-describedby={error ? "project-name-error" : undefined} />
            {error && <small className="field-error" id="project-name-error">{error}</small>}
          </label>
          <div className="form-footer">
            <span><ShieldCheck size={14} /> Only your workspace can see this project</span>
            <div><button className="button button-secondary" type="button" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit"><Plus size={16} /> Create project</button></div>
          </div>
        </form>
      </section>
    </div>
  );
}

function TeamDirectory({ tasks, onViewTasks, search }) {
  const roles = ["Product designer", "Product manager", "UX researcher", "Engineer"];
  const query = search.trim().toLowerCase();
  const visiblePeople = people.filter((person, index) =>
    !query || `${person.name} ${roles[index]}`.toLowerCase().includes(query),
  );

  return (
    <section className="directory-section">
      <div className="section-heading">
        <div><h2>Your team</h2><p>Choose a teammate to see their assigned tasks.</p></div>
        <span className="task-count">{visiblePeople.length} members</span>
      </div>
      <div className="team-grid">
        {visiblePeople.map((person) => {
          const index = people.indexOf(person);
          return (
          <article className="team-card" key={person.name}>
            <Avatar person={person} />
            <strong>{person.name}</strong>
            <span>{roles[index]}</span>
            <small>{tasks.filter((task) => task.assignee.name === person.name && task.status !== "Complete").length} open tasks</small>
            <button className="button button-secondary" type="button" onClick={() => onViewTasks(person.name)}>View tasks <ArrowRight size={14} /></button>
          </article>
          );
        })}
        {!visiblePeople.length && <div className="empty-state"><Search size={20} /><strong>No teammates found</strong><span>Try a different search.</span></div>}
      </div>
    </section>
  );
}

function DocumentsPage({ onOpenDocument, search }) {
  const documents = [
    { title: "Q3 product roadmap", type: "Planning document", updated: "Updated today", color: "purple" },
    { title: "Customer interview summary", type: "Research notes", updated: "Updated yesterday", color: "green" },
    { title: "Sprint planning template", type: "Team resource", updated: "Updated Aug 20", color: "orange" },
  ];
  const query = search.trim().toLowerCase();
  const visibleDocuments = documents.filter((document) =>
    !query || `${document.title} ${document.type}`.toLowerCase().includes(query),
  );

  return (
    <section className="directory-section">
      <div className="section-heading">
        <div><h2>Documents</h2><p>Workspace references and shared team files.</p></div>
        <span className="task-count">{visibleDocuments.length} files</span>
      </div>
      <div className="document-list">
        {visibleDocuments.map((document) => (
          <article className="document-row" key={document.title}>
            <span className={`document-icon document-icon-${document.color}`}><FileText size={17} /></span>
            <div><strong>{document.title}</strong><span>{document.type} · {document.updated}</span></div>
            <button className="button button-secondary" type="button" onClick={() => onOpenDocument(document)}>Open</button>
          </article>
        ))}
        {!visibleDocuments.length && <div className="empty-state"><Search size={20} /><strong>No documents found</strong><span>Try a different search.</span></div>}
      </div>
    </section>
  );
}

function PreferencesPage({ defaultPriority, onDefaultPriorityChange, taskNotifications, onTaskNotificationsChange }) {
  return (
    <section className="preferences-section">
      <div className="section-heading">
        <div><h2>Settings</h2><p>Choose how PulseWorks AI works for you.</p></div>
      </div>
      <div className="preference-row">
        <div><strong>Default task priority</strong><span>Used when you create a new task.</span></div>
        <select value={defaultPriority} onChange={(event) => onDefaultPriorityChange(event.target.value)} aria-label="Default task priority">
          <option>Low</option><option>Medium</option><option>High</option>
        </select>
      </div>
      <div className="preference-row">
        <div><strong>Task notifications</strong><span>Show workspace alerts when tasks are updated.</span></div>
        <button className={`toggle-switch${taskNotifications ? " toggle-on" : ""}`} type="button" role="switch" aria-checked={taskNotifications} aria-label="Task notifications" onClick={() => onTaskNotificationsChange((enabled) => !enabled)}><span /></button>
      </div>
    </section>
  );
}

function AnalyticsPage({ tasks, projects }) {
  const [quoteState, setQuoteState] = useState({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const completedTasks = tasks.filter((task) => task.status === "Complete").length;
  const openTasks = tasks.length - completedTasks;
  const completionRate = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;

  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 8000);

    const loadQuote = async () => {
      setQuoteState({ status: "loading" });
      try {
        const response = await fetch("https://dummyjson.com/quotes/random", {
          method: "GET",
          headers: { Accept: "application/json" },
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("The quote service returned an error.");
        if (!response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
          throw new Error("The quote service returned an unsupported response.");
        }

        const result = quoteSchema.safeParse(await response.json());
        if (!result.success) throw new Error("The quote service returned invalid data.");
        setQuoteState({ status: "success", quote: result.data });
      } catch {
        if (!controller.signal.aborted || timedOut) {
          setQuoteState({
            status: "error",
            message: timedOut
              ? "The quote service took too long to respond."
              : "The external insight is unavailable right now.",
          });
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    loadQuote();
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [refreshKey]);

  return (
    <section className="analytics-section">
      <div className="analytics-grid">
        <article className="summary-card">
          <div className="summary-top"><span className="summary-icon summary-icon-purple"><ListTodo size={18} /></span></div>
          <span className="summary-label">Total tasks</span>
          <div className="summary-value">{tasks.length} <span>tasks</span></div>
        </article>
        <article className="summary-card">
          <div className="summary-top"><span className="summary-icon summary-icon-green"><CheckCheck size={18} /></span></div>
          <span className="summary-label">Completed</span>
          <div className="summary-value">{completedTasks} <span>tasks</span></div>
        </article>
        <article className="summary-card">
          <div className="summary-top"><span className="summary-icon summary-icon-orange"><Clock3 size={18} /></span></div>
          <span className="summary-label">Open tasks</span>
          <div className="summary-value">{openTasks} <span>tasks</span></div>
        </article>
        <article className="summary-card">
          <div className="summary-top"><span className="summary-icon summary-icon-blue"><Activity size={18} /></span></div>
          <span className="summary-label">Completion rate</span>
          <div className="summary-value">{completionRate}<span>%</span></div>
          <div className="summary-progress"><span style={{ width: `${completionRate}%` }} /></div>
        </article>
      </div>

      <div className="analytics-lower-grid">
        <section className="project-progress-card analytics-project-card">
          <div className="widget-heading">
            <div><span className="widget-icon"><FolderKanban size={16} /></span><h2>Project completion</h2></div>
          </div>
          <div className="analytics-project-list">
            {projects.map((project) => {
              const projectTasks = tasks.filter((task) => task.project === project.name);
              const projectDone = projectTasks.filter((task) => task.status === "Complete").length;
              const projectProgress = projectTasks.length ? Math.round((projectDone / projectTasks.length) * 100) : 0;
              return (
                <div className="analytics-project" key={project.name}>
                  <div className="analytics-project-heading">
                    <span><span className={`project-dot dot-${project.color}`} />{project.name}</span>
                    <small>{projectDone}/{projectTasks.length} complete</small>
                  </div>
                  <div className="project-progress-track"><span style={{ width: `${projectProgress}%` }} /></div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="insight-card" aria-live="polite">
          <div className="widget-heading">
            <div><span className="widget-icon widget-icon-green"><Sparkles size={16} /></span><h2>Daily productivity insight</h2></div>
          </div>
          <p className="insight-source">A read-only quote from DummyJSON. No workspace or task data is sent.</p>
          {quoteState.status === "loading" && <p className="insight-state">Loading an external insight…</p>}
          {quoteState.status === "success" && (
            <blockquote className="insight-quote">
              <p>“{quoteState.quote.quote}”</p>
              <cite>— {quoteState.quote.author}</cite>
            </blockquote>
          )}
          {quoteState.status === "error" && (
            <div className="insight-error" role="alert">
              <p>{quoteState.message}</p>
              <button className="button button-secondary" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Try again</button>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [tasks, setTasks] = useState(initialTasks);
  const [projects, setProjects] = useState(initialProjects);
  const [showForm, setShowForm] = useState(false);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedAssignee, setSelectedAssignee] = useState(people[0].name);
  const [taskFilter, setTaskFilter] = useState("All tasks");
  const [popover, setPopover] = useState("");
  const [workspace, setWorkspace] = useState("Studio North");
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [notificationRead, setNotificationRead] = useState(false);
  const [defaultPriority, setDefaultPriority] = useState("Medium");
  const [taskNotifications, setTaskNotifications] = useState(true);
  const searchInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    authRequest("/auth/me")
      .then((user) => {
        if (active) setCurrentUser(user);
      })
      .catch((error) => {
        if (active && error.status !== 401) setAuthError(error.message);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (activePage === "My tasks" && task.assignee.name !== selectedAssignee) return false;
      if (activePage === "Projects" && selectedProject && task.project !== selectedProject) return false;
      if (taskFilter === "Open tasks" && task.status === "Complete") return false;
      if (taskFilter === "Completed" && task.status !== "Complete") return false;
      return !query || [task.title, task.description, task.project, task.assignee.name].some((value) => value.toLowerCase().includes(query));
    });
  }, [tasks, search, activePage, selectedAssignee, selectedProject, taskFilter]);
  const completedTasks = tasks.filter((task) => task.status === "Complete").length;
  const progress = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const openTasks = tasks.filter((task) => task.status !== "Complete").length;
  const dueSoonCount = tasks.filter((task) => task.status !== "Complete" && task.dueDate >= localDateString(new Date()) && task.dueDate <= dateInDays(7)).length;
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date()).toUpperCase();

  const createTask = (task) => {
    setTasks((current) => [task, ...current]);
    setShowForm(false);
  };
  const createProject = (name) => {
    const colors = ["purple", "orange", "green", "blue"];
    setProjects((current) => [...current, { name, color: colors[current.length % colors.length] }]);
    setSelectedProject(name);
    setActivePage("Projects");
    setShowProjectForm(false);
  };
  const selectProject = (name) => {
    setSelectedProject(name);
    setActivePage("Projects");
    setTaskFilter("All tasks");
  };
  const toggleTask = (id) => {
    setTasks((current) => current.map((task) => task.id === id
      ? { ...task, status: task.status === "Complete" ? "To do" : "Complete" }
      : task));
  };
  const duplicateTask = (task) => {
    setTasks((current) => [{ ...task, id: Date.now(), title: `${task.title} (copy)`, status: "To do" }, ...current]);
  };
  const deleteTask = (id) => setTasks((current) => current.filter((task) => task.id !== id));

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const navigate = (page) => {
    setActivePage(page);
    setPopover("");
    setWorkspaceMenuOpen(false);
    if (page !== "Projects") setSelectedProject("");
    setTaskFilter("All tasks");
  };

  const setWorkspaceChoice = (name) => {
    setWorkspace(name);
    setWorkspaceMenuOpen(false);
  };

  const signOut = async () => {
    try {
      await authRequest("/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setPopover("");
      setAuthError("");
    } catch (error) {
      setAuthError(error.message);
    }
  };

  if (authLoading) {
    return <main className="auth-loading" role="status">Loading your workspace...</main>;
  }
  if (!currentUser) {
    return <AuthScreen initialError={authError} onAuthenticated={(user) => { setCurrentUser(user); setAuthError(""); }} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        projects={projects}
        myTaskCount={tasks.filter((task) => task.assignee.name === people[0].name && task.status !== "Complete").length}
        selectedProject={selectedProject}
        onSelectProject={selectProject}
        workspace={workspace}
        workspaceMenuOpen={workspaceMenuOpen}
        onToggleWorkspaceMenu={() => setWorkspaceMenuOpen((open) => !open)}
        onSetWorkspace={setWorkspaceChoice}
        onAddProject={() => setShowProjectForm(true)}
        onUpgrade={() => setPopover(popover === "plan" ? "" : "plan")}
        onHelp={() => setPopover(popover === "help" ? "" : "help")}
        onProfile={() => setPopover(popover === "profile" ? "" : "profile")}
        currentUser={currentUser}
      />
      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button mobile-menu" type="button" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{activePage}</strong></div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={16} />
              <input ref={searchInputRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={activePage === "Settings" ? "Search unavailable" : "Search this page..."} aria-label="Search this page" disabled={activePage === "Settings"} />
              <kbd><Command size={11} /> K</kbd>
            </label>
            <div className="topbar-popover-wrap">
              <button
                className="icon-button topbar-icon"
                type="button"
                aria-label="Notifications"
                aria-expanded={popover === "notifications"}
                onClick={() => setPopover(popover === "notifications" ? "" : "notifications")}
              >
                <Bell size={18} />{!notificationRead && <span className="notification-dot" />}
              </button>
              {popover === "notifications" && (
                <div className="topbar-popover notification-popover">
                  <div className="popover-heading"><strong>Notifications</strong><button type="button" onClick={() => setNotificationRead(true)}>Mark all read</button></div>
                  {!taskNotifications
                    ? <div className="popover-empty"><p>Task alerts are turned off.</p><button type="button" onClick={() => navigate("Settings")}>Manage settings</button></div>
                    : notificationRead
                    ? <p className="popover-empty">You&apos;re all caught up.</p>
                    : <div className="notification-item"><span className="notification-item-dot" /><p><strong>Phoenix Baker</strong> completed Update user flow.<small>12 minutes ago</small></p></div>}
                </div>
              )}
            </div>
            <span className="topbar-divider" />
            <div className="topbar-popover-wrap">
              <button className="topbar-avatar-button" aria-label="Open profile menu" aria-expanded={popover === "profile"} type="button" onClick={() => setPopover(popover === "profile" ? "" : "profile")}><Avatar person={currentUser} /><ChevronDown size={14} /></button>
              {popover === "profile" && (
                <div className="topbar-popover profile-popover">
                  <div className="popover-user"><Avatar person={currentUser} /><span><strong>{currentUser.name}</strong><small>{currentUser.email} · {currentUser.role}</small></span></div>
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  <button type="button" onClick={() => navigate("My tasks")}>My tasks</button>
                  <button type="button" onClick={() => navigate("Settings")}>Settings</button>
                  <button type="button" onClick={signOut}>Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          <SystemStatusBanner />
          <div className="welcome-row">
            <div>
              <div className="date-kicker"><span className="live-dot" /> {todayLabel}</div>
              <h1>{activePage === "Overview" ? <>Good morning, {currentUser.name.split(" ")[0]} <span className="wave">✦</span></> : activePage === "Projects" && selectedProject ? selectedProject : activePage}</h1>
              <p className="welcome-subtitle">{activePage === "Overview" ? "Here's what's happening with your workspace today." : `Your ${activePage.toLowerCase()} workspace.`}</p>
            </div>
            <button className="button button-primary create-button" onClick={() => setShowForm(true)} type="button"><Plus size={17} /> Create task</button>
          </div>

          {activePage === "Overview" && <section className="summary-grid" aria-label="Workspace summary">
            <article className="summary-card">
              <div className="summary-top"><span className="summary-icon summary-icon-purple"><ListTodo size={18} /></span><span className="summary-change change-positive">+12.5%</span></div>
              <span className="summary-label">Open tasks</span><div className="summary-value">{openTasks} <span>tasks</span></div>
              <div className="summary-foot"><span>vs. last week</span><div className="mini-bars bars-purple"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div>
            </article>
            <article className="summary-card">
              <div className="summary-top"><span className="summary-icon summary-icon-green"><CheckCheck size={18} /></span><span className="summary-change change-positive">+8.2%</span></div>
              <span className="summary-label">Completed tasks</span><div className="summary-value">{completedTasks} <span>tasks</span></div>
              <div className="summary-foot"><span>vs. last week</span><div className="mini-bars bars-green"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div>
            </article>
            <article className="summary-card">
              <div className="summary-top"><span className="summary-icon summary-icon-orange"><Clock3 size={18} /></span><span className="summary-trend">On track</span></div>
              <span className="summary-label">Due soon</span><div className="summary-value">{dueSoonCount} <span>tasks</span></div>
              <div className="summary-foot"><span>Next 7 days</span><div className="mini-bars bars-orange"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div>
            </article>
            <article className="summary-card">
              <div className="summary-top"><span className="summary-icon summary-icon-blue"><Activity size={18} /></span><span className="summary-trend">{progress}% complete</span></div>
              <span className="summary-label">Project progress</span><div className="summary-value">On track</div>
              <div className="summary-progress"><span style={{ width: `${Math.max(progress, 4)}%` }} /></div>
            </article>
          </section>}

          {activePage === "Projects" && (
            <section className="project-picker-section">
              <div className="section-heading">
                <div><h2>{selectedProject ? "Selected project" : "Choose a project"}</h2><p>{selectedProject ? "Tasks below are filtered to this project." : "Select a project to see its work."}</p></div>
                {selectedProject && <button className="button button-secondary" type="button" onClick={() => setSelectedProject("")}>All projects</button>}
              </div>
              <div className="project-picker-grid">
                {projects.filter((project) => !search.trim() || project.name.toLowerCase().includes(search.trim().toLowerCase())).map((project) => {
                  const projectTasks = tasks.filter((task) => task.project === project.name);
                  const projectDone = projectTasks.filter((task) => task.status === "Complete").length;
                  return (
                    <button className={`project-picker-card${selectedProject === project.name ? " project-picker-selected" : ""}`} key={project.name} type="button" onClick={() => setSelectedProject(project.name)}>
                      <span className={`project-dot dot-${project.color}`} />
                      <strong>{project.name}</strong>
                      <span>{projectTasks.length} tasks · {projectDone} complete</span>
                      <ArrowRight size={15} />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {(activePage === "Overview" || activePage === "Tasks" || activePage === "My tasks" || activePage === "Projects") && <section className="tasks-section">
            <div className="section-heading">
              <div>
                <div className="section-title-row"><h2>{activePage === "Projects" ? selectedProject || "All project tasks" : activePage === "My tasks" ? `Tasks for ${selectedAssignee.split(" ")[0]}` : activePage === "Tasks" ? "All workspace tasks" : "Tasks for you"}</h2><span className="task-count">{visibleTasks.length}</span></div>
                <p>{activePage === "Projects" ? "Plan, assign, and track project work." : activePage === "Tasks" ? "Track and update tasks across your workspace." : "Keep your momentum going."}</p>
              </div>
              <div className="task-controls">
                {activePage === "My tasks" && (
                  <select className="filter-button assignee-filter" value={selectedAssignee} onChange={(event) => setSelectedAssignee(event.target.value)} aria-label="Filter tasks by teammate">
                    {people.map((person) => <option key={person.name} value={person.name}>{person.name}</option>)}
                  </select>
                )}
                <select className="filter-button" value={taskFilter} onChange={(event) => setTaskFilter(event.target.value)} aria-label="Filter tasks by status">
                  <option>All tasks</option><option>Open tasks</option><option>Completed</option>
                </select>
                {activePage !== "My tasks" && <button className="button button-secondary view-button" type="button" onClick={() => navigate("My tasks")}>View my tasks <ArrowRight size={15} /></button>}
              </div>
            </div>
            <div className="tasks-list">
              {visibleTasks.length ? visibleTasks.map((task) => <TaskCard task={task} onToggle={toggleTask} onDuplicate={duplicateTask} onDelete={deleteTask} key={task.id} />) : (
                <div className="empty-state"><Search size={20} /><strong>No tasks found</strong><span>Try a different search, or create a new task.</span><button className="button button-secondary" type="button" onClick={() => setShowForm(true)}><Plus size={15} /> Create task</button></div>
              )}
            </div>
            <button className="add-task-inline" type="button" onClick={() => setShowForm(true)}><Plus size={16} /> Add a task</button>
          </section>}

          {activePage === "Team" && <TeamDirectory tasks={tasks} search={search} onViewTasks={(name) => { setSelectedAssignee(name); navigate("My tasks"); }} />}
          {activePage === "Documents" && <DocumentsPage search={search} onOpenDocument={setSelectedDocument} />}
          {activePage === "Analytics" && <AnalyticsPage tasks={tasks} projects={projects} />}
          {activePage === "Settings" && <PreferencesPage defaultPriority={defaultPriority} onDefaultPriorityChange={setDefaultPriority} taskNotifications={taskNotifications} onTaskNotificationsChange={setTaskNotifications} />}

          {activePage === "Overview" && <section className="bottom-grid">
            <article className="project-progress-card">
              <div className="widget-heading"><div><span className="widget-icon"><FolderKanban size={16} /></span><h2>Project progress</h2></div><button className="text-action" type="button" onClick={() => navigate("Projects")}>View projects <ArrowRight size={14} /></button></div>
              {projects.slice(0, 3).map((project) => {
                const projectTasks = tasks.filter((task) => task.project === project.name);
                const projectDone = projectTasks.filter((task) => task.status === "Complete").length;
                const projectProgress = projectTasks.length ? Math.round((projectDone / projectTasks.length) * 100) : 0;
                return (
                  <button className="progress-project progress-project-button" key={project.name} type="button" onClick={() => selectProject(project.name)}>
                    <span className="progress-project-title"><span className={`project-dot dot-${project.color}`} /><strong>{project.name}</strong><span>{projectDone}/{projectTasks.length} tasks</span></span>
                    <span className="project-progress-track"><span style={{ width: `${projectProgress}%` }} /></span>
                    <span className="progress-project-foot"><span>{projectProgress}% complete</span><ArrowRight size={14} /></span>
                  </button>
                );
              })}
            </article>
            <article className="activity-card">
              <div className="widget-heading"><div><span className="widget-icon widget-icon-green"><Activity size={16} /></span><h2>Recent activity</h2></div><button className="text-action" type="button" onClick={() => navigate("Team")}>View team <ArrowRight size={14} /></button></div>
              <div className="activity-item"><Avatar person={people[1]} small /><div><p><strong>Phoenix</strong> completed <b>Update user flow</b></p><span>12 min ago · Product design</span></div><CheckCircle2 size={16} className="activity-check" /></div>
              <div className="activity-item"><Avatar person={people[2]} small /><div><p><strong>Lana</strong> commented on <b>Q3 roadmap</b></p><span>1 hour ago · Product design</span></div><span className="activity-comment">2</span></div>
            </article>
          </section>}
          <footer className="page-footer"><span>© {new Date().getFullYear()} PulseWorks AI</span><span><span className="footer-status-dot" /> Your workspace is up to date</span><button type="button" onClick={() => navigate("Settings")}><Settings2 size={14} /> Settings</button></footer>
        </div>
      </main>
      {popover === "plan" && <div className="sidebar-flyout" role="dialog" aria-label="Plan details"><button className="icon-button flyout-close" type="button" aria-label="Close plan details" onClick={() => setPopover("")}><X size={15} /></button><strong>Free workspace plan</strong><p>You&apos;re using 6.8 GB of 10 GB storage. Contact your workspace owner to explore plan options.</p></div>}
      {popover === "help" && <div className="sidebar-flyout" role="dialog" aria-label="Help and support"><button className="icon-button flyout-close" type="button" aria-label="Close help" onClick={() => setPopover("")}><X size={15} /></button><strong>Need a hand?</strong><p>Our team can help with workspace setup and task workflows.</p><a href="mailto:support@pulseworks.ai">Email support <ArrowRight size={13} /></a></div>}
      {showForm && <TaskForm onClose={() => setShowForm(false)} onCreate={createTask} projects={projects} initialProject={activePage === "Projects" ? selectedProject : ""} defaultPriority={defaultPriority} />}
      {showProjectForm && <ProjectForm onClose={() => setShowProjectForm(false)} onCreate={createProject} existingProjects={projects} />}
      {selectedDocument && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelectedDocument(null)}><section className="task-modal document-modal" role="dialog" aria-modal="true" aria-labelledby="document-preview-title"><div className="modal-header"><div><span className="modal-eyebrow"><FileText size={14} /> DOCUMENT PREVIEW</span><h2 id="document-preview-title">{selectedDocument.title}</h2><p>{selectedDocument.type} · {selectedDocument.updated}</p></div><button className="icon-button modal-close" type="button" aria-label="Close document preview" onClick={() => setSelectedDocument(null)}><X size={19} /></button></div><div className="document-preview-content"><p>This shared workspace document is available to your team. Connect a document provider to load and collaborate on the full file.</p><button className="button button-secondary" type="button" onClick={() => setSelectedDocument(null)}>Close preview</button></div></section></div>}
    </div>
  );
}

export default App;
