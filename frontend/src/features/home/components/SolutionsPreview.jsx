import SolutionGrid from '../../solutions/components/SolutionGrid';

// V7 "Broad product sourcing": eyebrow, heading, intro, four-column category cards.
export default function SolutionsPreview() {
  return (
    <section id="solutions" className="px-[6%] py-12 md:px-[7%] md:py-[70px]">
      <div className="mx-auto max-w-[1200px]">
        <p className="eyebrow">Broad product sourcing</p>
        <h2 className="mt-2 mb-3.5 text-[28px] leading-tight font-bold md:text-[34px]">
          Everything your fleet needs. One place to start.
        </h2>
        <p className="max-w-[760px] leading-relaxed text-muted-foreground">
          From a single replacement accessory to a complex, multi-vehicle project, Sparka helps you navigate a broad
          marketplace of commercial fleet products. These are examples—not the limits of what we can source.
        </p>
        <div className="mt-[30px]">
          <SolutionGrid />
        </div>
      </div>
    </section>
  );
}
