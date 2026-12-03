import { useState } from 'react'
import { Check, KeyRound, ShieldCheck, Sliders } from 'lucide-react'
import { isGroqConfigured } from '../../lib/groqApi.js'

const GROQ_MODELS = [
  { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (Fast)' },
  { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B (Smart)' },
  { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B' },
]

export default function SettingsView({ workspaceName, onWorkspaceNameChange, aiModel, onAiModelChange }) {
  const [nameInput, setNameInput] = useState(workspaceName)
  const [notifications, setNotifications] = useState(true)
  const [saved, setSaved] = useState(false)
  const groqReady = isGroqConfigured()

  function handleSave(event) {
    event.preventDefault()
    onWorkspaceNameChange(nameInput.trim() || 'Studio North')
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="workspace-view">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">WORKSPACE SETTINGS</p>
          <h1>Settings</h1>
          <p className="welcome-subtitle">Manage your workspace preferences, AI model, and external API integration.</p>
        </div>
      </div>

      <div className="settings-grid">
        <form className="settings-card" onSubmit={handleSave}>
          <div className="settings-card-header">
            <Sliders size={18} />
            <h2>General Preferences</h2>
          </div>

          <label className="settings-field">
            <span>Workspace name</span>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Studio North"
            />
          </label>

          <label className="settings-field">
            <span>Default Groq AI Model</span>
            <select value={aiModel} onChange={(e) => onAiModelChange(e.target.value)}>
              {GROQ_MODELS.map((model) => (
                <option key={model.id} value={model.id}>{model.label}</option>
              ))}
            </select>
          </label>

          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
            />
            <span>Enable task due-date notifications</span>
          </label>

          <div className="settings-actions">
            <button type="submit" className="primary-button">
              {saved ? <><Check size={16} /> Saved</> : 'Save preferences'}
            </button>
          </div>
        </form>

        <section className="settings-card">
          <div className="settings-card-header">
            <KeyRound size={18} />
            <h2>External API Security</h2>
          </div>
          <p className="settings-copy">
            PulseWorks AI consumes the <strong>Groq Chat Completions API</strong> using environment variables
            (<code>VITE_GROQ_API_KEY</code>), request timeouts, abort signals, and Zod schema validation.
          </p>
          <div className={`api-status-box ${groqReady ? 'connected' : 'missing'}`}>
            <ShieldCheck size={18} />
            <div>
              <strong>{groqReady ? 'Groq API Key Detected' : 'Groq API Key Missing'}</strong>
              <small>
                {groqReady
                  ? 'Configured safely via .env (key value is hidden).'
                  : 'Add VITE_GROQ_API_KEY to Frontend/.env.local and restart the dev server.'}
              </small>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
