import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RevealItem } from '@/shared/components/Reveal';

// The picture that takes the card's place on hover: the category's photo when it has one,
// otherwise its icon drawn large. Only on devices with a real pointer; touch users see the text.
function HoverVisual({ icon: Icon, image, title }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
    >
      {image ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full scale-105 object-cover transition-transform duration-700 group-hover:scale-100"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#15555b_0%,#0d363c_45%,#071b20_100%)]">
          <Icon
            className="size-24 scale-75 text-spark drop-shadow-[0_0_28px_rgb(232_184_74/0.45)] transition-transform duration-500 group-hover:scale-100"
            strokeWidth={1.25}
          />
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/90 to-transparent p-6 pt-12 font-display text-lg font-bold text-white">
        {title}
      </span>
    </span>
  );
}

// One card of the spaced category grid. On the home page (not detailed) the text gives way
// to a picture on hover; the Solutions page keeps the text and its example list.
export default function SolutionCard({
  icon: Icon,
  title,
  text,
  examples,
  image,
  highlight,
  detailed = false,
  className,
  children,
  ...props
}) {
  const visual = !detailed && !highlight;
  return (
    <RevealItem
      as="article"
      className={cn(
        'group relative flex flex-col rounded-3xl border p-7 transition-colors duration-300 md:p-8',
        highlight ? 'border-night bg-night text-white' : 'bg-background hover:bg-steel',
        className
      )}
      {...props}
    >
      <div className={cn('flex flex-1 flex-col', visual && 'transition-opacity duration-300 group-hover:opacity-0')}>
        <span
          aria-hidden="true"
          className={cn(
            'grid size-11 place-items-center rounded-xl border transition-all duration-300',
            highlight
              ? 'border-spark/40 bg-spark/10 text-spark'
              : 'bg-background text-primary group-hover:border-spark/50 group-hover:text-[#b5871f] group-hover:shadow-[0_0_24px_-6px_var(--spark)]'
          )}
        >
          <Icon className="size-5" />
        </span>
        <h3 className="mt-6 text-lg leading-snug font-bold">{title}</h3>
        <p className={cn('mt-2 text-[15px] leading-relaxed', highlight ? 'text-white/65' : 'text-muted-foreground')}>{text}</p>
        {detailed && (
          <ul className="mt-5 grid gap-2 border-t pt-5 text-sm">
            {examples.map((e) => (
              <li key={e} className={cn('flex gap-2', highlight ? 'text-white/80' : 'text-foreground/80')}>
                <Check className={cn('mt-0.5 size-4 shrink-0', highlight ? 'text-spark' : 'text-primary')} aria-hidden="true" />
                {e}
              </li>
            ))}
          </ul>
        )}
        {children}
      </div>
      {visual && <HoverVisual icon={Icon} image={image} title={title} />}
    </RevealItem>
  );
}
