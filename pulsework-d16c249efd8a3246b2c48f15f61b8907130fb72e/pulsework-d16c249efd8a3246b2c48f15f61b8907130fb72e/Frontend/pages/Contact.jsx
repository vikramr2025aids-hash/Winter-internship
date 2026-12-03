import { useState } from 'react'

export default function Contact() {
  const [sent, setSent] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    setSent(true)
  }

  return (
    <main className="public-page">
      <header className="page-intro">
        <p className="page-eyebrow">GET IN TOUCH</p>
        <h1>We’re here to help.</h1>
        <p>Have a question? Send our team a message.</p>
      </header>
      <form className="simple-page-card contact-form" onSubmit={handleSubmit}>
        <label>Your name<input name="name" autoComplete="name" required maxLength={100} /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Message<textarea name="message" rows={5} required maxLength={2000} /></label>
        <button className="primary-button" type="submit">Send message</button>
        {sent && <p className="contact-success" role="status">Thanks for reaching out. This demo form isn’t connected to a messaging service yet.</p>}
      </form>
    </main>
  )
}
