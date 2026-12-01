import { useState } from "react";
import { NavLink } from "react-router-dom";
import { BookOpenCheck, FileText, GraduationCap, History, LayoutDashboard, ListChecks, Menu, MessageSquare, NotebookText, Star, X } from "lucide-react";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/chat", label: "Ask your PDF", icon: MessageSquare },
  { to: "/summaries", label: "Summaries", icon: NotebookText },
  { to: "/exam", label: "Exam analyzer", icon: GraduationCap },
  { to: "/important", label: "Important questions", icon: Star },
  { to: "/pyq", label: "PYQ matcher", icon: History },
  { to: "/mcq", label: "MCQ practice", icon: ListChecks },
  { to: "/quiz", label: "Practice test", icon: BookOpenCheck },
];

function NavList({ onNavigate }) {
  return (
    <nav className="mt-6 space-y-1 px-3">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === "/"} onClick={onNavigate}
          className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${isActive ? "bg-brand-600 text-white" : "text-slate-300 hover:bg-ink-soft hover:text-white"}`}>
          <Icon size={18} /> {label}
        </NavLink>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-6 pt-6">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white"><NotebookText size={20} /></div>
      <div className="leading-tight text-white"><div className="font-extrabold">Smart Document</div><div className="text-sm text-slate-400">Assistant</div></div>
    </div>
  );
}

export default function Layout({ children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 bg-ink lg:block"><div className="sticky top-0"><Brand /><NavList /></div></aside>

      <header className="sticky top-0 z-20 flex items-center justify-between bg-ink px-4 py-3 lg:hidden">
        <div className="font-extrabold text-white">Smart Document Assistant</div>
        <button aria-label="Open menu" onClick={() => setOpen(true)} className="text-white"><Menu /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-ink">
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-4 top-4 text-white"><X /></button>
            <Brand /><NavList onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10"><div className="mx-auto max-w-5xl animate-rise">{children}</div></main>
    </div>
  );
}
