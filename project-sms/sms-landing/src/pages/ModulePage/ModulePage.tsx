import './ModulePage.css';
import '../../components/ShowcaseSection/ShowcaseSection.css';
import '../../components/QuestionsSection/QuestionsSection.css';
import Nav from '../../components/Nav/Nav';
import Footer from '../../components/Footer/Footer';
import FeesSection from '../../components/FeesSection/FeesSection';
import { ConnectedDemo } from '../../components/ShowcaseSection/ConnectedDemo';
import { DEMOS } from '../../data/videoManifest';
import { CONTACT, PRODUCT } from '../../data/site';
import { MODULE_PAGES, type ModulePageData } from '../../data/pages';

function Demo({ page }: { page: ModulePageData }) {
  if (page.key === 'fees') return <FeesSection />;
  return (
    <section className="flow band">
      <div className="wrap">
        {page.key === 'attendance' ? (
          <ConnectedDemo
            title="See both sides"
            desc="These are recordings of the real product with a sample institute."
            steps={[
              { video: DEMOS.adminAttendance, who: 'Admin', text: 'Marks the class and saves' },
              { video: DEMOS.studentAttendance, who: 'Student', text: 'Sees it on their yearly calendar' },
            ]}
          />
        ) : (
          <ConnectedDemo
            title="What students open"
            desc="These are recordings of the real student portal with a sample institute."
            steps={[
              { video: DEMOS.studentDashboard, who: 'Dashboard', text: 'New material and announcements' },
              { video: DEMOS.studentMaterials, who: 'Study material', text: 'Assignments with their due dates' },
              { video: DEMOS.studentNotices, who: 'Notice board', text: 'Updates meant for that student' },
            ]}
          />
        )}
      </div>
    </section>
  );
}

export default function ModulePage({ page }: { page: ModulePageData }) {
  return (
    <>
      <Nav base="/" />
      <main>
        <section className="mod-hero on-board" id="top">
          <div className="wrap">
            <p className="mod-trail">
              <a href="/">{PRODUCT.name}</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{page.label}</span>
            </p>
            <h1>{page.heading}</h1>
            <p className="mod-lead">{page.lead}</p>
            <div className="mod-cta">
              <a className="btn btn-yellow" href={CONTACT.demoUrl} target="_blank" rel="noopener noreferrer">
                Book a demo on WhatsApp
              </a>
              <a className="btn btn-chalk" href="/#pricing">See pricing</a>
            </div>
          </div>
        </section>

        <section className="mod-points band">
          <div className="wrap">
            <h2>How it works</h2>
            <ul>
              {page.points.map((point) => (
                <li key={point.title}>
                  <h3>{point.title}</h3>
                  <p>{point.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Demo page={page} />

        <section className="qs band">
          <div className="wrap qs-grid">
            <h2>Common questions</h2>
            <div>
              {page.questions.map((item, i) => (
                <details key={item.q} open={i === 0}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <nav className="mod-more" aria-label={`More of ${PRODUCT.name}`}>
          <div className="wrap">
            <h2>More of {PRODUCT.name}</h2>
            <ul>
              {MODULE_PAGES.filter((other) => other !== page).map((other) => (
                <li key={other.path}><a href={other.path}>{other.label}</a></li>
              ))}
              <li><a href="/">All modules and pricing</a></li>
            </ul>
          </div>
        </nav>
      </main>
      <Footer base="/" />
    </>
  );
}
