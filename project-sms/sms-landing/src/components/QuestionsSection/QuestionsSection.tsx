import './QuestionsSection.css';
import { PRODUCT } from '../../data/site';

/** Answers describe what the product does today. Update them when that changes. */
const QUESTIONS = [
  {
    q: `Who is ${PRODUCT.name} for?`,
    a: 'Coaching institutes teaching classes 9 to 12 and droppers. You set up your own streams, subjects and target exams, such as JEE, NEET, CUET or the boards.',
  },
  {
    q: 'Is anyone using it already?',
    a: `JJ Institute of Science runs on the earlier system we built for a single institute. ${PRODUCT.name} grew out of it, rebuilt so that many institutes can each have their own. It is now open to its first ones.`,
  },
  {
    q: 'What does it cost?',
    a: 'Plans depend on how many students you have. Send us the number and we will reply with a price.',
  },
  {
    q: 'Can teachers and parents log in?',
    a: 'Teachers can use a staff account, and you choose which modules it opens. There is no parent login today.',
  },
  {
    q: 'Can students pay their fees online?',
    a: 'Not yet. You collect the money as you do now and record it. Students see what they have paid and what is due.',
  },
  {
    q: 'Is there a mobile app?',
    a: 'Not in the Play Store or App Store. It runs in the browser on phones and computers, so there is nothing to install.',
  },
  {
    q: 'Where do study material files go?',
    a: 'Keep them where they are, for example in Google Drive, and paste the link into the right class and subject folder.',
  },
  {
    q: 'Who can see our data?',
    a: 'Each institute’s records are kept separate. Inside yours, staff open only the modules you allow, and students see only what is meant for them.',
  },
];

export default function QuestionsSection() {
  return (
    <section className="qs band" id="questions">
      <div className="wrap qs-grid">
        <div>
          <h2>Straight answers</h2>
          <p className="lede">{PRODUCT.name} is new, so this also says what it does not do yet.</p>
        </div>
        <div>
          {QUESTIONS.map((item, i) => (
            <details key={item.q} open={i === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
