// V7 logo-first masthead: the original metallic Sparka logo, full width, above the navigation.
// The logo file is an extract from the V7 design reference. Final rights and a vector/transparent
// master are still to be confirmed by Sparka (see public/images/CREDITS.md).
export default function Masthead() {
  return (
    <div
      id="masthead"
      className="relative flex h-[clamp(175px,29vw,355px)] items-center justify-center overflow-hidden border-b-2 border-spark bg-[radial-gradient(ellipse_at_center,#15454a_0%,#071b20_62%,#041116_100%)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,#ffffff0b_50%,transparent_70%)]"
      />
      <img
        src="/images/v7-logo-1200.webp"
        srcSet="/images/v7-logo-720.webp 720w, /images/v7-logo-1200.webp 1200w"
        sizes="(min-width: 980px) 900px, 96vw"
        alt="Sparka Solutions logo"
        width="1200"
        height="800"
        fetchPriority="high"
        // The logo art sits on textured black: "lighten" drops the black and the mask fades its edges.
        className="h-full w-[min(96vw,900px)] object-contain mix-blend-lighten [mask-image:radial-gradient(ellipse_50%_50%_at_center,#000_62%,transparent_100%)]"
      />
    </div>
  );
}
