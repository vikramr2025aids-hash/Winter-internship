import { useEffect, useState } from 'react'
import { ShieldCheck, Users } from 'lucide-react'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''

async function readResponse(response) {
  const result = response.status === 204 ? {} : await response.json()
  if (!response.ok) {
    const error = new Error(result.error || 'Unable to complete the request.')
    error.status = response.status
    throw error
  }
  return result.data
}

export default function AdminUsersView({ currentUser }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetch(`${apiBaseUrl}/api/users`, { credentials: 'include' })
      .then(readResponse)
      .then((data) => { if (active) setUsers(data) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function updateRole(user, role) {
    setError('')
    try {
      const response = await fetch(`${apiBaseUrl}/api/users/${user.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      })
      const updatedUser = await readResponse(response)
      setUsers((current) => current.map((item) => item.id === updatedUser.id ? updatedUser : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <section className="admin-users">
      <div className="admin-users-heading">
        <span className="admin-users-icon"><ShieldCheck size={19} /></span>
        <div><h1>Team access</h1><p>Review accounts and assign administrator or member access.</p></div>
      </div>
      {error && <p className="task-error" role="alert">{error}</p>}
      {loading ? <div className="empty-state">Loading team members...</div> : users.length === 0 ? (
        <div className="empty-state"><Users size={20} /><strong>No accounts found</strong></div>
      ) : (
        <div className="admin-user-list">
          {users.map((user) => (
            <article className="admin-user-row" key={user.id}>
              <span className="student-avatar">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
              <span className="student-copy"><strong>{user.name}{user.id === currentUser.id ? ' (you)' : ''}</strong><small>{user.email}</small></span>
              <label className="admin-role-field">
                <span className="sr-only">Role for {user.name}</span>
                <select
                  aria-label={`Role for ${user.name}`}
                  value={user.role}
                  disabled={user.id === currentUser.id}
                  onChange={(event) => updateRole(user, event.target.value)}
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
