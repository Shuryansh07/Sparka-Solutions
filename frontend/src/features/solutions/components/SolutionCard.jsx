import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RevealItem } from '@/shared/components/Reveal';

// One V7 category card: teal symbol, title, short description; a light-teal highlight card.
export default function SolutionCard({ icon: Icon, title, text, examples, highlight, detailed = false }) {
  return (
    <RevealItem
      as="article"
      className={cn(
        'flex min-h-[190px] flex-col rounded-[10px] border p-6 transition-[transform,box-shadow] duration-200 hover:-translate-y-[3px] hover:shadow-[0_10px_25px_rgba(10,48,54,.10)] motion-reduce:transition-none',
        highlight ? 'border-[#92c9c6] bg-[#e9f6f4]' : 'border-border bg-white'
      )}
    >
      <Icon aria-hidden="true" className="size-8 text-primary" strokeWidth={1.75} />
      <h3 className="mt-4 font-sans text-base leading-snug font-bold">{title}</h3>
      <p className="mt-2 text-sm leading-normal text-[#61787c]">{text}</p>
      {detailed && (
        <ul className="mt-5 grid gap-2 border-t pt-4 text-sm">
          {examples.map((e) => (
            <li key={e} className="flex gap-2 text-foreground/80">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              {e}
            </li>
          ))}
        </ul>
      )}
    </RevealItem>
  );
}
