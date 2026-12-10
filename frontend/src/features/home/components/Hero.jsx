import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const ease = [0.22, 1, 0.36, 1];
const rise = (delay) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.7, ease },
});

// V7 hero: centred copy on the dark gradient, then the fleet showcase photo on its own.
export default function Hero() {
  return (
    <>
      <section className="bg-[linear-gradient(110deg,#071b20_0%,#103a40_75%,#0d2a30)] px-5 pt-14 pb-12 text-center text-white md:pt-16 md:pb-14">
        <div className="mx-auto max-w-[930px]">
          <motion.p className="eyebrow" {...rise(0)}>
            Your full-service fleet products &amp; solutions partner
          </motion.p>
          <motion.h1
            className="mx-auto mt-[18px] mb-6 text-[clamp(32px,6.2vw,82px)] leading-[1.04] font-bold tracking-[-0.02em] uppercase"
            {...rise(0.08)}
          >
            The right <br />
            technology. <br />
            <span className="text-[#53c5c3]">
              The right <br />
              solution.
            </span>
          </motion.h1>
          <motion.p
            className="mx-auto max-w-[680px] text-[11px] leading-relaxed font-extrabold tracking-[1.5px] text-spark-soft md:text-xs"
            {...rise(0.16)}
          >
            COMPLETE PRODUCT SOURCING&nbsp;&nbsp;•&nbsp;&nbsp;INDUSTRY EXPERTISE&nbsp;&nbsp;•&nbsp;&nbsp;ONE TRUSTED PARTNER
          </motion.p>
          <motion.p
            className="mx-auto mt-[18px] mb-6 max-w-[810px] text-[17px] leading-[1.75] text-[#c9d9dc] md:text-[19px]"
            {...rise(0.22)}
          >
            We start with what you need—not with what we sell. From essential fleet supplies, accessories and outfitting
            to advanced electronics and specialized equipment, we help you find the right products across manufacturers,
            backed by knowledgeable people and coordinated support.
          </motion.p>
          <motion.div className="flex flex-wrap justify-center gap-3" {...rise(0.3)}>
            <Button asChild size="lg" className="group h-auto rounded-[5px] px-[21px] py-3.5 font-bold">
              <Link to="/discovery">
                Find Your Solution
                <ArrowRight className="transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline-light"
              size="lg"
              className="h-auto rounded-[5px] border-[#8ba9ac] bg-transparent px-[21px] py-3.5 font-normal"
            >
              <Link to="/#how">How It Works</Link>
            </Button>
          </motion.div>
        </div>
      </section>

      <motion.figure
        className="mx-auto mt-[38px] mb-[70px] w-[min(1120px,92%)] overflow-hidden rounded-[18px] bg-[#0b282c] shadow-[0_22px_60px_#08262b26] md:w-[min(1120px,86%)]"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.9, ease }}
      >
        {/* V7 design reference image, cropped below the mockup UI that was baked into it. */}
        <img
          src="/images/v7-fleet-showcase.webp"
          alt="Commercial trucks and fleet vehicles photographed at an industrial facility at dusk"
          width="800"
          height="278"
          decoding="async"
          className="block aspect-[800/278] min-h-[200px] w-full object-cover"
        />
      </motion.figure>
    </>
  );
}
