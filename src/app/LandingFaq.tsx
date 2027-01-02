import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { EnvelopeIcon, MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { faqTopics } from '../data/auctionFaqs';

export default function LandingFaq() {
  const { hash } = useLocation();
  const [active, setActive] = useState(faqTopics[0]);

  useEffect(() => {
    if (hash === '#faq') document.getElementById('faq')?.scrollIntoView();
  }, [hash]);

  return (
    <section className="landing-faq" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">Frequently asked <em>questions</em></h2>
      <div className="faq-panel">
        <div className="faq-topics" role="group" aria-label="FAQ topics">
          {faqTopics.map(topic => (
            <button
              key={topic.title}
              type="button"
              aria-pressed={topic === active}
              aria-controls="faq-questions"
              onClick={() => setActive(topic)}
            >
              <topic.Icon aria-hidden="true" />{topic.title}
            </button>
          ))}
        </div>
        <div className="faq-questions" id="faq-questions" role="group" aria-label={active.title}>
          {active.questions.map(([question, answer, email]) => (
            <details key={question} name="auction-faq">
              <summary>
                {question}
                <span aria-hidden="true"><PlusIcon /><MinusIcon /></span>
              </summary>
              <p>{answer}</p>
              {email && <a href={`mailto:${email}`}><EnvelopeIcon aria-hidden="true" />{email}</a>}
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
