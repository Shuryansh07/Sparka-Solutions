const PILLARS = ['Knowledge', 'Relationships', 'Execution'];

// V7 experience band. Copy follows the handoff: Sparka is new; the experience is its people's.
export default function Experience() {
  return (
    <section
      id="about"
      className="grid items-center gap-6 bg-[linear-gradient(115deg,#0a292e,#12464c)] px-[6%] py-14 text-white md:grid-cols-[.7fr_1.3fr] md:gap-[65px] md:px-[7%] md:py-[75px]"
    >
      <div
        aria-hidden="true"
        className="flex min-h-[175px] flex-col items-center justify-center gap-[9px] rounded-[18px] border border-[#4c8c90] bg-[radial-gradient(circle_at_center,#1b5c61,#0a292e)] text-[13px] font-bold tracking-[2px] text-[#e7d0a5] uppercase md:min-h-[275px]"
      >
        {PILLARS.map((p, i) => (
          <span key={p} className="contents">
            <span>{p}</span>
            {i < PILLARS.length - 1 && <strong className="text-[27px] text-[#61c7c5]">×</strong>}
          </span>
        ))}
      </div>

      <div>
        <p className="eyebrow">Experience behind the recommendation</p>
        <h2 className="my-4 text-[clamp(30px,3.5vw,46px)] leading-[1.16] font-bold">
          Experienced people. A qualified network. Working for you.
        </h2>
        <div className="grid gap-4 text-base leading-[1.7] text-[#d3e5e4]">
          <p>
            Sparka is a newly established, independent technology sourcing business drawing on experienced industry
            professionals and a qualified installation network. We combine that perspective with careful research and
            human review to help you make informed purchasing decisions.
          </p>
          <p>
            Our role doesn’t end at finding a product. Where you want it, we coordinate integration and installation
            through qualified partner providers working under agreement.
          </p>
          <p className="text-xs text-[#b4d0cf]">
            Sparka is an independent company. The experience described here belongs to our people and partner network.
          </p>
        </div>
      </div>
    </section>
  );
}
