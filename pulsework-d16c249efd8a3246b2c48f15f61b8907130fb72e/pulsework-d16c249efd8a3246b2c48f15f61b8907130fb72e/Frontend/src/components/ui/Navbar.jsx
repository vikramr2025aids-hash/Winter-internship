import { Bell, Plus } from 'lucide-react'
import { pageLinks } from '../../../lib/pageLinks.js'

export default function Navbar({ title, onAddStudent, onNavigate, activePath }) {
  return (
    <header className="student-navbar">
      <a className="student-navbar-brand" href="/" onClick={(event) => onNavigate?.(event, '/')}>PulseWorks AI</a>
      {title && <span className="student-navbar-title">{title}</span>}
      <nav className="student-navbar-links" aria-label="Main navigation">
        {pageLinks.map(({ label, href }) => (
          <a
            className={activePath === href ? 'active' : ''}
            href={href}
            key={href}
            onClick={(event) => onNavigate?.(event, href)}
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="student-navbar-actions">
        <button className="student-navbar-notifications" aria-label="Notifications"><Bell size={18} /></button>
        {onAddStudent && <button className="student-navbar-add" onClick={onAddStudent}><Plus size={16} /> Add student</button>}
      </div>
    </header>
  )
}
