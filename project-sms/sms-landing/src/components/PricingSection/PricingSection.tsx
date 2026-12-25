import { useState } from 'react';
import { Check } from 'lucide-react';
import './PricingSection.css';
import { PRODUCT, whatsappUrl } from '../../data/site';
import { FEATURE_GROUPS, OFFERS, PLANS, YEARLY_MONTHS, rupees, yearlyFull, type Billing, type Plan } from '../../data/plans';

const trialMessage = (plan: Plan, billing: Billing) =>
  `Hello, I run a coaching institute and would like to start the ${OFFERS.trialDays}-day free trial of ${PRODUCT.name} on the ${plan.name} plan (${billing}).`;

const largeMessage = `Hello, my coaching institute has more than ${PLANS[PLANS.length - 1].students} students. I would like to know the ${PRODUCT.name} price for us.`;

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
              Pay yearly <span>1 month free</span>
            </button>
          </div>
        </div>

        <ul className="price-plans">
          {PLANS.map((plan) => (
            <li key={plan.id} className={plan.popular ? 'is-popular' : undefined}>
              {plan.popular && <p className="price-tag">Best choice</p>}
              <h3>{plan.name}</h3>
              <p className="price-students">For up to <strong>{plan.students.toLocaleString('en-IN')}</strong> active students</p>
              {yearly && <p className="price-was"><s>{rupees(yearlyFull(plan))}</s> <span>Save {rupees(yearlyFull(plan) - plan.yearly)}</span></p>}
              <p className={`price-amount${yearly ? ' is-yearly' : ''}`}>
                <strong>{rupees(yearly ? plan.yearly : plan.monthly)}</strong>
                <span>{yearly ? 'a year' : 'a month'}</span>
              </p>
              {yearly && <p className="price-note">Pay for {YEARLY_MONTHS - 1} months, get {YEARLY_MONTHS}</p>}

              {yearly ? (
                <dl className="price-facts">
                  <div>
                    <dt>You pay</dt>
                    <dd>{rupees(plan.yearly)}</dd>
                  </div>
                  <div>
                    <dt>You get</dt>
                    <dd>{YEARLY_MONTHS - 1} + 1 months</dd>
                  </div>
                  <div>
                    <dt>Setup</dt>
                    <dd>Free</dd>
                  </div>
                </dl>
              ) : (
                <dl className="price-facts">
                  <div>
                    <dt>Setup</dt>
                    <dd>{rupees(OFFERS.setupFeeMonthly)}, once</dd>
                  </div>
                  <div>
                    <dt>First payment</dt>
                    <dd>{rupees(plan.monthly + OFFERS.setupFeeMonthly)} <span>({rupees(plan.monthly)} + {rupees(OFFERS.setupFeeMonthly)})</span></dd>
                  </div>
                  <div>
                    <dt>From month 2</dt>
                    <dd>{rupees(plan.monthly)} / month</dd>
                  </div>
                </dl>
              )}

              {plan.note && <p className="price-plan-note">{plan.note}</p>}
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
          <li className="price-custom">
            <h3>More than {PLANS[PLANS.length - 1].students.toLocaleString('en-IN')} students?</h3>
            <p className="price-students">Every feature, for as many students as you have.</p>
            <p className="price-amount"><strong>Talk to us</strong></p>
            <p className="price-note">We will work out a price that fits the size of your institute.</p>
            <a className="btn btn-line" href={whatsappUrl(largeMessage)} target="_blank" rel="noopener noreferrer">
              Talk to us
            </a>
          </li>
        </ul>

        <ul className="price-clear">
          <li>
            <strong>No hidden charges.</strong>
            <span>Monthly plans have a one-time setup of {rupees(OFFERS.setupFeeMonthly)} with the first month; yearly plans have none.</span>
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
