import { RevealGroup, RevealItem } from '@/shared/components/Reveal';
import { PROCESS_STEPS } from '@/shared/data/site';

// V7 process band: three steps on dark teal with gold numbered rings.
export default function ProcessStrip() {
  return (
    <section id="how" aria-label="How it works" className="bg-night-3 px-[7%] py-[35px] text-white">
      <RevealGroup as="ol" stagger={0.12} className="mx-auto grid max-w-[1200px] gap-5 md:grid-cols-3">
        {PROCESS_STEPS.map((s) => (
          <RevealItem as="li" key={s.num} className="flex items-center gap-[15px]">
            <span className="grid size-[42px] shrink-0 place-items-center rounded-full border border-spark text-spark">
              {s.num}
            </span>
            <div>
              <h3 className="font-sans text-base font-bold uppercase">{s.title}</h3>
              <p className="text-[13px] leading-snug text-[#b6d1d3]">{s.text}</p>
            </div>
          </RevealItem>
        ))}
      </RevealGroup>
    </section>
  );
}
