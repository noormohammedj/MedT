import { HOW_IT_WORKS } from '../data/content';
import { Reveal, SectionHead } from '../components/Reveal';

export function HowItWorks() {
  return (
    <section className="section how" aria-labelledby="how-title">
      <div className="container">
        <SectionHead eyebrow="How it works" title={<span id="how-title">From first question to travelling home</span>} center />
        <ol className="how-steps">
          {HOW_IT_WORKS.map((s, n) => (
            <Reveal key={s.title} delay={n * 0.08} className="how-step">
              <span className="how-num">{n + 1}</span>
              <s.icon className="how-icon" aria-hidden />
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
