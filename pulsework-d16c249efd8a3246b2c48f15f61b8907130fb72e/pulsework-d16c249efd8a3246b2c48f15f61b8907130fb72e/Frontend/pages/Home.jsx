import { ArrowRight, Sparkles } from 'lucide-react'

export default function Home() {
  return (
    <main className="public-page home-page">
      <section className="home-hero">
        <span className="home-badge"><Sparkles size={14} /> YOUR TEAM’S NEW WORKSPACE</span>
        <h1>Make room for<br /><span>great work.</span></h1>
        <p>Projects, team knowledge, and the next big idea—all moving forward together.</p>
        <a className="primary-button" href="/">Go to your workspace <ArrowRight size={16} /></a>
      </section>
    </main>
  )
}
