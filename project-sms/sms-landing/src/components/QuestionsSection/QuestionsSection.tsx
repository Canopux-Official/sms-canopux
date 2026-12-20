import './QuestionsSection.css';
import { PRODUCT } from '../../data/site';
import { QUESTIONS } from '../../data/questions';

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
