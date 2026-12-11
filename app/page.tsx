import Pond from "@/components/Pond";
import NycClock from "@/components/NycClock";
import NowPlaying from "@/components/NowPlaying";
import { experience, logoCluster, logos, profile, projects, type Project } from "@/lib/content";

function InkoSketch() {
  return (
    <svg width="150" height="96" viewBox="0 0 120 80" fill="none" stroke="#4a3a2a" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M28 36 L54 20 M28 44 L54 60 M70 20 L92 36 M70 60 L92 44 M62 25 L62 55" stroke="#2f8aa0" />
      <circle cx="20" cy="40" r="9" fill="#fffaf0" />
      <circle cx="62" cy="16" r="9" fill="#fffaf0" />
      <circle cx="62" cy="64" r="9" fill="#fffaf0" />
      <circle cx="100" cy="40" r="9" fill="#fffaf0" />
    </svg>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const shotClass = project.image ? (project.image.kind === "icon" ? "shot icon" : "shot") : "shot inko";
  return (
    <article className="card project" id={project.id}>
      <div className={shotClass}>
        {project.image ? <img src={project.image.src} alt={project.image.alt} loading="lazy" /> : <InkoSketch />}
      </div>
      <div className="project-head">
        <h3>{project.name}</h3>
        <span className="date">{project.date}</span>
      </div>
      {project.award && <span className="award">{project.award}</span>}
      <p>{project.description}</p>
      <ul className="stack" aria-label="Built with">
        {project.stack.map((tech) => (
          <li key={tech}>{tech}</li>
        ))}
      </ul>
      <div className="links">
        {project.links.map((link) => (
          <a key={link.href} className="btn" href={link.href}>
            {link.label}
          </a>
        ))}
      </div>
    </article>
  );
}

export default function Home() {
  return (
    <>
      <Pond />

      <nav className="site-nav" aria-label="Sections">
        <a href="#top">home</a>
        <a href="#work">work</a>
        <a href="#projects">projects</a>
        <a href="#contact">say hi</a>
      </nav>

      <main id="top">
        <section className="hero">
          <p className="hello">hello, i&apos;m</p>
          <h1>
            Evan Lei
            <span className="me-photo" aria-hidden="true">
              <img src="/images/me.png" alt="" />
              <svg className="me-arrow" width="44" height="34" viewBox="0 0 44 34" fill="none">
                <path d="M40 30 C30 30 14 26 8 8 M8 8 L4 17 M8 8 L16 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>that&apos;s me</span>
            </span>
          </h1>
          <p className="lede">
            I&apos;m a CS student at{" "}
            <span className="chip crown" data-tip="Columbia University">
              <img src={logos.columbia} alt="" />
            </span>{" "}
            <strong>Columbia University</strong>. I like building things I&apos;d actually use, lately with computer
            vision and real-time collaboration.
          </p>
          <p className="lede small">
            Off the keyboard, I play clarinet in the Columbia University Orchestra and run long distances.
          </p>
          <div className="links center">
            <a className="btn" href={profile.github}>GitHub</a>
            <a className="btn" href={profile.linkedin}>LinkedIn</a>
            <a className="btn" href={`mailto:${profile.email}`}>Email</a>
          </div>
          <p className="hint">psst: click the water to feed the koi</p>
          <a className="wade" href="#work">
            dive in ↓
          </a>
        </section>

        <section className="section" id="work" aria-labelledby="work-title">
          <h2 id="work-title" className="section-title">where i&apos;ve worked</h2>
          <div className="card work">
            <p className="work-intro">
              I&apos;ve built software at{" "}
              <span className="cluster">
                {logoCluster.map((job) => (
                  <span key={job.org} className={job.padLogo ? "logo pad" : "logo"} data-tip={`${job.role} @ ${job.org}`}>
                    <img src={job.logo} alt={job.logoAlt} />
                  </span>
                ))}
              </span>{" "}
              a defense contractor and two research labs.
            </p>
            <ol className="exp-list">
              {experience.map((job) => (
                <li className="exp" key={job.org}>
                  <div className="exp-head">
                    <h3>{job.org}</h3>
                    <span className="date">{job.when}</span>
                  </div>
                  <p className="role">{job.role}</p>
                  <p>{job.summary}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" id="projects" aria-labelledby="projects-title">
          <h2 id="projects-title" className="section-title">things i&apos;ve built</h2>
          <div className="project-grid">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </section>

        <section className="section" id="contact" aria-labelledby="contact-title">
          <div className="card contact">
            <h2 id="contact-title">say hi</h2>
            <p>
              Want to talk about a project, running gear, or a good trail?{" "}
              <a className="inline" href={`mailto:${profile.email}`}>Send me an email →</a>
            </p>
            <div className="links center">
              <a className="btn" href={profile.linkedin}>LinkedIn</a>
              <a className="btn" href={profile.github}>GitHub</a>
            </div>
            <NycClock />
          </div>
        </section>
      </main>

      <NowPlaying />
    </>
  );
}
