import { RevealGroup, RevealItem } from '@/shared/components/Reveal';

const CARDS = [
  {
    img: '/images/v7-fleet-showcase.webp',
    alt: 'Commercial vehicles illustrating support for operations at scale',
    size: [800, 278],
    kicker: 'Large & national fleets',
    title: 'Support for operations at scale',
    text: 'Multi-vehicle projects researched with you and coordinated across your locations.',
    position: 'object-center',
  },
  {
    img: '/images/v7-fleet-small.webp',
    alt: 'Commercial vehicles illustrating personal attention for every vehicle',
    size: [700, 370],
    kicker: 'Small & growing fleets',
    title: 'Personal attention for every vehicle',
    text: 'Practical solutions for local businesses, owner-operators and growing teams.',
    position: 'object-center',
  },
];

// V7 fleet-size stories: centred intro, two photo cards, closing promise.
export default function FleetScale() {
  return (
    <section id="fleets" className="border-b border-[#dae7e5] bg-[#f5f8f7] px-[6%] py-16 text-[#12383d] md:px-[7%] md:py-24">
      <div className="mx-auto mb-[38px] max-w-[760px] text-center">
        <p className="eyebrow !tracking-[2px] !text-[#277a7c]">Built around your operation</p>
        <h2 className="my-3.5 text-[clamp(30px,3.6vw,46px)] leading-[1.16] font-bold">Every Fleet. Every Size. Every Need.</h2>
        <p className="text-[17px] leading-[1.7] text-[#587174]">
          Small and growing fleets as well as large and national operations. However many vehicles you run, Sparka helps
          you find the right products, equipment and technology for your operation.
        </p>
      </div>

      <RevealGroup className="mx-auto grid max-w-[1190px] gap-6 md:grid-cols-2 md:gap-[30px]">
        {CARDS.map((c) => (
          <RevealItem
            as="article"
            key={c.kicker}
            className="min-w-0 overflow-hidden rounded-[15px] border border-[#dce7e5] bg-white shadow-[0_10px_30px_#092c3010]"
          >
            <img
              src={c.img}
              alt={c.alt}
              loading="lazy"
              width={c.size[0]}
              height={c.size[1]}
              className={`block h-[220px] w-full object-cover md:h-[295px] ${c.position}`}
            />
            <div className="px-6 pt-6 pb-7 md:px-8 md:pt-[29px] md:pb-[34px]">
              <span className="text-[11px] font-extrabold tracking-[1.7px] text-[#237a7c] uppercase">{c.kicker}</span>
              <h3 className="my-3 text-[23px] leading-[1.2] font-bold md:text-[25px]">{c.title}</h3>
              <p className="text-[15px] leading-[1.65] text-[#587174]">{c.text}</p>
            </div>
          </RevealItem>
        ))}
      </RevealGroup>

      <p className="mt-9 text-center text-[17px] font-bold text-[#28565a]">
        We start with what you need—not with what we sell.
      </p>
    </section>
  );
}
