import { MotionConfig } from 'motion/react';
import { Faq, Footer, Safety } from './sections/Closing';
import { Features } from './sections/Features';
import { Hero } from './sections/Hero';
import { HowItWorks } from './sections/HowItWorks';
import { Nav } from './sections/Nav';
import { Planner } from './sections/Planner';
import { Roadmap } from './sections/Roadmap';
import { Hospitals, Patients } from './sections/Value';
import { Walkthrough } from './sections/Walkthrough';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#features">Skip to features</a>
      <Nav />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <Walkthrough />
        <Patients />
        <Planner />
        <Hospitals />
        <Roadmap />
        <Safety />
        <Faq />
      </main>
      <Footer />
    </MotionConfig>
  );
}
