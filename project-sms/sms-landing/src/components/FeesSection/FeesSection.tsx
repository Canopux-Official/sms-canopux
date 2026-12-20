import { useState } from 'react';
import './FeesSection.css';

const FEE = 60000;
const DISCOUNT = 5000;
const INSTALMENTS = [
  { label: 'First', due: '15 Apr 2026', amount: 20000 },
  { label: 'Second', due: '15 Aug 2026', amount: 20000 },
  { label: 'Third', due: '15 Dec 2026', amount: 15000 },
];
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export default function FeesSection() {
  const [paid, setPaid] = useState([true, false, false]);
  const received = INSTALMENTS.reduce((sum, item, i) => sum + (paid[i] ? item.amount : 0), 0);
  const net = FEE - DISCOUNT;

  return (
    <section className="fees band" id="fees">
      <div className="wrap fees-grid">
        <div>
          <h2>Know who has paid and who still owes</h2>
          <p className="lede">
            Set the fee for a class and target exam once, split it into instalments and assign it to students. The dues list
            keeps itself up to date.
          </p>
          <ul className="fees-list">
            <li>Give one student a discount and note the reason.</li>
            <li>Record cash, UPI, card, bank transfer or cheque. Each payment gets a receipt number.</li>
            <li>Download the dues list as a spreadsheet file before you start calling.</li>
            <li>Students check their own instalments and payments under My Fees.</li>
          </ul>
          <p className="fees-limit">It keeps the record of money you collect. It does not take payments online yet.</p>
        </div>

        <div className="ledger">
          <div className="ledger-head">
            <h3>Rohan Gupta</h3>
            <p>Class 12, sample fee record</p>
          </div>
          <dl>
            <div><dt>Course fee</dt><dd>{rupees(FEE)}</dd></div>
            <div><dt>Sibling discount</dt><dd>−{rupees(DISCOUNT)}</dd></div>
            <div className="is-sum"><dt>To pay</dt><dd>{rupees(net)}</dd></div>
          </dl>
          <ul>
            {INSTALMENTS.map((item, i) => (
              <li key={item.label}>
                <span className="ledger-what">
                  <strong>{item.label} instalment</strong>
                  <span>Due {item.due}</span>
                </span>
                <span className="ledger-amount">{rupees(item.amount)}</span>
                <button
                  type="button"
                  className={paid[i] ? 'is-paid' : ''}
                  aria-label={`${item.label} instalment: ${paid[i] ? 'paid, undo' : 'record payment'}`}
                  onClick={() => setPaid((p) => p.map((v, j) => (j === i ? !v : v)))}
                >
                  {paid[i] ? 'Paid' : 'Record payment'}
                </button>
              </li>
            ))}
          </ul>
          <dl className="ledger-foot" aria-live="polite">
            <div><dt>Received</dt><dd>{rupees(received)}</dd></div>
            <div className="is-due"><dt>Still due</dt><dd>{rupees(net - received)}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}
