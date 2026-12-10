import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DISCOVERY_PATHS } from '@/shared/data/site';

// V7 closing call to action. Start Discovery leads to the three equal entry routes,
// which are also linked directly underneath, including a person to talk to.
export default function Callout() {
  return (
    <section id="start" className="bg-[#0b2d32] px-[6%] py-[65px] text-center text-white md:px-[7%]">
      <p className="eyebrow">Let’s start with your needs</p>
      <h2 className="mt-4 text-[28px] leading-tight font-bold md:text-[32px]">Tell us what you’re trying to accomplish.</h2>
      <p className="mx-auto mt-4 max-w-xl text-[#b7d5d6]">
        Answer a few questions about your fleet, describe it in your own words, or talk to a person. A Sparka
        representative confirms the details with you before any proposal.
      </p>
      <Button asChild size="lg" className="group mt-6 h-auto rounded-[5px] px-[21px] py-3.5 font-bold">
        <Link to="/discovery">
          Start Discovery
          <ArrowRight className="transition-transform group-hover:translate-x-1" />
        </Link>
      </Button>
      <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
        {DISCOVERY_PATHS.map((p) => (
          <li key={p.to}>
            <Link to={p.to} className="text-[#b7d5d6] underline-offset-4 hover:text-white hover:underline">
              {p.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
