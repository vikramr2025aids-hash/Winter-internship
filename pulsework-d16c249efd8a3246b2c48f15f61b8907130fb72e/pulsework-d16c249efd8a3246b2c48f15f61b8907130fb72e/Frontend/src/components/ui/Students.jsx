import { Users } from 'lucide-react'

export default function Students({ students = [] }) {
  return (
    <section className="students-panel" aria-labelledby="students-heading">
      <div className="students-panel-heading">
        <div><h2 id="students-heading">Students</h2><p>{students.length} {students.length === 1 ? 'student' : 'students'} in your workspace</p></div>
      </div>
      {students.length === 0 ? (
        <div className="students-empty"><Users size={24} /><span>No students yet</span><small>Add students to see them here.</small></div>
      ) : (
        <ul className="students-list">
          {students.map((student) => (
            <li className="student-row" key={student.id ?? student.email}>
              <span className="student-avatar">{student.name?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
              <span className="student-copy"><strong>{student.name}</strong><small>{student.email}</small></span>
              {student.status && <span className="student-status">{student.status}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
