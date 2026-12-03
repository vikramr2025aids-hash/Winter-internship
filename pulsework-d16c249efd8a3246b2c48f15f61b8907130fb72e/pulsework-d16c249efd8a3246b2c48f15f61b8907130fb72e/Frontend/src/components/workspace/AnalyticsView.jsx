import { useEffect, useRef, useState } from 'react'
import { AlertCircle, BarChart3, CheckCircle2, Clock, RefreshCw, Sparkles } from 'lucide-react'
import { streamWorkspaceInsights, isGroqConfigured } from '../../lib/groqApi.js'

function renderFormattedLine(rawLine) {
  const cleaned = rawLine.replace(/^\s*[-*•]\s+/, '').trim()
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="ai-insight-lead">{part.slice(2, -2)}</strong>
    }
    return <span key={i}>{part.replace(/\*/g, '')}</span>
  })
}

export default function AnalyticsView({ tasks, aiModel }) {
  const [insights, setInsights] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const abortRef = useRef(null)

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  const total = tasks.length
  const completed = tasks.filter((t) => t.completed).length
  const open = total - completed
  const completionRate = total ? Math.round((completed / total) * 100) : 0

  const priorities = ['High', 'Medium', 'Low'].map((level) => ({
    level,
    count: tasks.filter((t) => t.priority === level).length,
  }))

  const assignees = Object.entries(
    tasks.reduce((acc, task) => {
      acc[task.assignee] = (acc[task.assignee] || 0) + 1
      return acc
    }, {})
  )

  async function handleGenerateInsights() {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setError('')
    setInsights('')
    try {
      await streamWorkspaceInsights(tasks, {
        model: aiModel,
        signal: controller.signal,
        onChunk: (text) => setInsights(text),
      })
    } catch (err) {
      if (err.name === 'AbortError' || err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      setError(err.message || 'Failed to fetch AI insights.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="workspace-view">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">WORKSPACE ANALYTICS</p>
          <h1>Analytics &amp; Insights</h1>
          <p className="welcome-subtitle">Track team velocity, task distribution, and AI-powered recommendations.</p>
        </div>
        <button
          className="primary-button"
          onClick={handleGenerateInsights}
          disabled={loading}
        >
          <Sparkles size={16} />
          {loading ? 'Analyzing...' : 'Generate AI Insights'}
        </button>
      </div>

      <section className="stats-grid" aria-label="Analytics metrics">
        <article className="stat-card">
          <div className="stat-top">
            <span className="stat-icon mint"><CheckCircle2 size={18} /></span>
            <span className="stat-trend">{completionRate}%</span>
          </div>
          <strong className="stat-number">{completionRate}%</strong>
          <span className="stat-label">Completion rate</span>
          <div className="stat-progress green-progress"><span style={{ width: `${completionRate}%` }} /></div>
          <small>{completed} of {total} tasks completed</small>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span className="stat-icon lavender"><Clock size={18} /></span>
            <span className="stat-trend">Active</span>
          </div>
          <strong className="stat-number">{open.toString().padStart(2, '0')}</strong>
          <span className="stat-label">Open tasks</span>
          <div className="stat-progress"><span style={{ width: `${total ? (open / total) * 100 : 0}%` }} /></div>
          <small>Remaining in current sprint</small>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span className="stat-icon peach"><BarChart3 size={18} /></span>
            <span className="stat-trend">{assignees.length} members</span>
          </div>
          <strong className="stat-number">{total.toString().padStart(2, '0')}</strong>
          <span className="stat-label">Total tracked items</span>
          <div className="stat-progress"><span style={{ width: '100%' }} /></div>
          <small>Across all priorities</small>
        </article>
      </section>

      <section className="analytics-grid">
        <article className="analytics-panel">
          <h2>Priority Breakdown</h2>
          <div className="breakdown-list">
            {priorities.map(({ level, count }) => {
              const pct = total ? Math.round((count / total) * 100) : 0
              return (
                <div className="breakdown-row" key={level}>
                  <div className="breakdown-label">
                    <span>{level}</span>
                    <strong>{count} ({pct}%)</strong>
                  </div>
                  <div className="stat-progress">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </article>

        <article className="analytics-panel">
          <h2>Assignee Workload</h2>
          <div className="breakdown-list">
            {assignees.map(([name, count]) => {
              const pct = total ? Math.round((count / total) * 100) : 0
              return (
                <div className="breakdown-row" key={name}>
                  <div className="breakdown-label">
                    <span>{name}</span>
                    <strong>{count} tasks</strong>
                  </div>
                  <div className="stat-progress green-progress">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </article>
      </section>

      <section className="ai-insights-panel" aria-live="polite">
        <div className="ai-insights-header">
          <div className="ai-insights-title">
            <Sparkles size={18} />
            <h2>Pulse AI Workspace Insights</h2>
            <span className={`api-badge ${isGroqConfigured() ? 'connected' : 'missing'}`}>
              {isGroqConfigured() ? 'Groq API Connected' : 'API Key Missing'}
            </span>
          </div>
          {insights && (
            <button className="text-button" onClick={handleGenerateInsights} disabled={loading}>
              <RefreshCw size={14} /> Refresh
            </button>
          )}
        </div>

        {error && (
          <div className="ai-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {!insights && !loading && !error && (
          <p className="ai-placeholder">
            Click <strong>Generate AI Insights</strong> to analyze your current tasks using Groq ({aiModel}).
          </p>
        )}

        {loading && !insights && <p className="ai-placeholder">Connecting to Groq...</p>}

        {insights && (
          <ul className="ai-insights-list">
            {insights.split('\n').filter((line) => line.trim()).map((line, index, arr) => (
              <li key={index} className="ai-insight-item">
                <span className="ai-insight-bullet" aria-hidden="true" />
                <span>
                  {renderFormattedLine(line)}
                  {loading && index === arr.length - 1 && <span className="ai-cursor" aria-hidden="true" />}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
