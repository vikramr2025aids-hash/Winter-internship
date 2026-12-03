import { useState } from 'react'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''

async function readResponse(response) {
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Unable to authenticate.')
  return result.data
}

export default function AuthView({ mode, onSuccess, onNavigate }) {
  const isRegister = mode === 'register'
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await fetch(`${apiBaseUrl}/api/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isRegister ? values : { email: values.email, password: values.password }),
      })
      onSuccess(await readResponse(response))
    } catch (requestError) {
      setError(requestError.message || 'Unable to authenticate.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-heading">
        <a className="auth-brand" href="/" onClick={(event) => onNavigate(event, '/')}>PulseWorks AI</a>
        <span className="auth-eyebrow">{isRegister ? 'CREATE YOUR ACCOUNT' : 'WELCOME BACK'}</span>
        <h1 id="auth-heading">{isRegister ? 'Get started with PulseWorks' : 'Sign in to your workspace'}</h1>
        <p>{isRegister ? 'Create an account to organize your team’s work.' : 'Enter your credentials to continue.'}</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label className="form-field">
              <span>Name</span>
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={values.name}
                onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
              />
            </label>
          )}
          <label className="form-field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={values.email}
              onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              minLength={8}
              maxLength={128}
              value={values.password}
              onChange={(event) => setValues((current) => ({ ...current, password: event.target.value }))}
            />
            {isRegister && <small className="auth-hint">Use at least 8 characters.</small>}
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to PulseWorks?'}{' '}
          <a
            href={isRegister ? '/login' : '/register'}
            onClick={(event) => onNavigate(event, isRegister ? '/login' : '/register')}
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </a>
        </p>
      </section>
    </main>
  )
}
