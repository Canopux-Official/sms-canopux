import './StartSection.css';

const STEPS = [
  { title: 'Message us', text: 'Tell us your classes, the exams you prepare for and how many students you have.' },
  { title: 'We set up your institute', text: 'You get your web address and an admin login. Admins confirm each login with a code sent by email.' },
  { title: 'You add your students', text: 'Type them in or import an Excel sheet. Enrollment numbers are created for you.' },
  { title: 'Students log in', text: 'They use their enrollment number and password, in any browser, on a phone or a computer.' },
];

export default function StartSection() {
  return (
    <section className="start band" id="start">
      <div className="wrap">
        <h2>From first message to first login</h2>
        <ol>
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <span aria-hidden="true">{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
