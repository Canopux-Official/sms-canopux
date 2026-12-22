import { useState } from 'react';
import { Check } from 'lucide-react';
import './PricingSection.css';
import { PRODUCT, whatsappUrl } from '../../data/site';
import { FEATURE_GROUPS, OFFERS, PLANS, rupees, type Billing, type Plan } from '../../data/plans';

const trialMessage = (plan: Plan, billing: Billing) =>
  `Hello, I run a coaching institute and would like to start the ${OFFERS.trialDays}-day free trial of ${PRODUCT.name} on the ${plan.name} plan (${billing}).`;

export default function PricingSection() {
  const [billing, setBilling] = useState<Billing>('monthly');
  const yearly = billing === 'yearly';

  return (
    <section className="price band on-board" id="pricing">
      <div className="wrap">
        <div className="price-head">
          <div>
            <h2>Simple pricing. Every feature, in every plan.</h2>
            <p className="lede">
              Plans differ only in how many students you can have. Start with a {OFFERS.trialDays}-day free trial and pay nothing until you decide.
            </p>
          </div>
          <div className="price-switch" role="group" aria-label="Pay monthly or yearly">
            <button type="button" aria-pressed={!yearly} onClick={() => setBilling('monthly')}>Pay monthly</button>
            <button type="button" aria-pressed={yearly} onClick={() => setBilling('yearly')}>
              Pay yearly <span>2 months free</span>
            </button>
          </div>
        </div>

        <ul className="price-plans">
          {PLANS.map((plan) => (
            <li key={plan.id} className={plan.popular ? 'is-popular' : undefined}>
              {plan.popular && <p className="price-tag">Most institutes pick this</p>}
              <h3>{plan.name}</h3>
              <p className="price-students">For up to <strong>{plan.students.toLocaleString('en-IN')}</strong> active students</p>
              <p className="price-amount">
                <strong>{rupees(yearly ? plan.yearly : plan.monthly)}</strong>
                <span>{yearly ? 'a year' : 'a month'}</span>
              </p>
              <p className="price-note">
                {yearly
                  ? `Same as ${rupees(Math.round(plan.yearly / 12))} a month, paid once a year`
                  : `Or ${rupees(plan.yearly)} a year, which is 2 months free`}
              </p>

              <dl className="price-facts">
                <div>
                  <dt>Setup</dt>
                  <dd>{yearly ? 'Free' : `${rupees(OFFERS.setupFeeMonthly)}, once`}</dd>
                </div>
                <div>
                  <dt>First payment</dt>
                  <dd>{rupees(yearly ? plan.yearly : plan.monthly + OFFERS.setupFeeMonthly)}</dd>
                </div>
                <div>
                  <dt>After that</dt>
                  <dd>{yearly ? `${rupees(plan.yearly)} each year` : `${rupees(plan.monthly)} each month`}</dd>
                </div>
                {plan.extra && (
                  <div>
                    <dt>More students</dt>
                    <dd>{plan.extra}</dd>
                  </div>
                )}
              </dl>

              <p className="price-support"><span>Help you get:</span> {plan.support}</p>
              <a
                className={`btn ${plan.popular ? 'btn-yellow' : 'btn-line'}`}
                href={whatsappUrl(trialMessage(plan, billing))}
                target="_blank"
                rel="noopener noreferrer"
              >
                Start {OFFERS.trialDays}-day free trial
              </a>
            </li>
          ))}
        </ul>

        <ul className="price-clear">
          <li>
            <strong>No GST added today.</strong>
            <span>The price you see is the full price you pay. If GST ever applies, we will tell you before your next payment.</span>
          </li>
          <li>
            <strong>Free for {OFFERS.trialDays} days.</strong>
            <span>Every feature, up to 100 students. You pay only if you decide to continue.</span>
          </li>
          <li>
            <strong>Grow any time.</strong>
            <span>Only active students count. When you outgrow your plan, move up and keep all your data.</span>
          </li>
        </ul>

        <div className="price-features">
          <h3>What you get in every plan</h3>
          <div className="price-groups">
            {FEATURE_GROUPS.map((group) => (
              <div key={group.title} className="price-group">
                <h4>{group.title}</h4>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}><Check size={18} aria-hidden="true" /> {item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
