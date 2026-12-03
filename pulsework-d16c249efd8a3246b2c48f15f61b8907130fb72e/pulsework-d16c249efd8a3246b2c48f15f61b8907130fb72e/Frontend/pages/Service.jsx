import { BrainCircuit, Cloud, ListChecks, UsersRound } from 'lucide-react'

const services = [
  { icon: ListChecks, title: 'Project coordination', text: 'Keep plans, tasks, and milestones clear for everyone on the team.' },
  { icon: Cloud, title: 'Shared workspace', text: 'Bring team files and project context together in one accessible place.' },
  { icon: UsersRound, title: 'Team collaboration', text: 'Make it easier to share updates and keep work moving forward.' },
  { icon: BrainCircuit, title: 'AI knowledge tools', text: 'Find useful answers in your team’s shared knowledge.' },
]

export default function Service() {
  return (
    <main className="public-page">
      <header className="page-intro">
        <p className="page-eyebrow">WHAT WE DO</p>
        <h1>One workspace.<br />More momentum.</h1>
        <p>Simple tools that help your team stay organized and connected.</p>
      </header>
      <section className="services-grid">
        {services.map(({ icon: Icon, title, text }) => (
          <article className="service-card" key={title}>
            <span className="service-icon"><Icon size={20} /></span>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </section>
    </main>
  )
}
