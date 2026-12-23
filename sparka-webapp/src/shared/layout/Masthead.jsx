// Logo-first masthead from the V7 design: the full metallic logo centred on solid black
// that fades out to teal at the edges,
// with a gold rule underneath. The logo art has a transparent background (cut from the
// original black-backed artwork), so the teal shows through.
export default function Masthead() {
  return (
    <div className="relative isolate flex h-[175px] items-center justify-center overflow-hidden border-b-2 border-[#c8a76a] bg-[radial-gradient(ellipse_at_center,#000_0%,#000_22%,#04151a_45%,#0d363c_75%,#15555b_100%)] sm:h-[220px] md:h-[clamp(220px,29vw,355px)]">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,#ffffff0b_50%,transparent_70%)]"
      />
      <div className="h-full">
        <img
          src="/images/masthead-logo-1200.webp"
          srcSet="/images/masthead-logo-720.webp 720w, /images/masthead-logo-1200.webp 1200w"
          sizes="(min-width: 768px) 540px, 70vw"
          alt="Sparka Solutions: the right technology, the right solution"
          width="1200"
          height="796"
          decoding="async"
          fetchPriority="high"
          className="block h-full w-auto max-w-[92vw] py-3 drop-shadow-[0_5px_28px_#0008] md:py-5"
        />
      </div>
    </div>
  );
}
