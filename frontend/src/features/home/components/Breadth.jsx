import { BREADTH_CHIPS } from '@/shared/data/site';

// V7 breadth highlight: centred heading over a wrap of category chips.
export default function Breadth() {
  return (
    <section className="bg-[#f3f8f7] px-[18px] py-12 text-center text-[#18343b] md:px-[6%] md:pt-[65px] md:pb-[70px]">
      <p className="text-xs font-extrabold tracking-[2.3px] text-[#087f85] uppercase">More than fleet technology</p>
      <h2 className="mx-auto my-3 max-w-[860px] text-[clamp(29px,3.7vw,48px)] leading-[1.13] font-bold">
        If your fleet needs it, start with Sparka.
      </h2>
      <p className="mx-auto mt-3.5 mb-7 max-w-[780px] leading-[1.7] text-[#50646a]">
        Equipment, parts, accessories, technology, vehicle outfitting and specialty requests—our role is to research and
        source the right fit, not limit you to a short catalog.
      </p>
      <ul className="mx-auto flex max-w-[1030px] flex-wrap justify-center gap-[11px]">
        {BREADTH_CHIPS.map((c) => (
          <li
            key={c}
            className="rounded-xl border border-[#c8dedb] bg-white px-[11px] py-[11px] text-xs font-bold text-[#1e4b50] shadow-[0_3px_10px_rgba(20,75,75,.05)] md:px-[17px] md:py-3.5 md:text-base"
          >
            {c}
          </li>
        ))}
      </ul>
    </section>
  );
}
