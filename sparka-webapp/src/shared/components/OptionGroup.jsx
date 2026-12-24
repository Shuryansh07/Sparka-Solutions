'use client';

import { Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useId } from 'react';
import { cn } from '@/lib/utils';

// Options are strings, or { value, label?, description? }.
const toItem = (o) => (typeof o === 'string' ? { value: o, label: o } : { ...o, label: o.label || o.value });

// Accessible single-select (radiogroup) or multi-select (toggle buttons) tiles. A description
// shows on hover, keyboard focus or once selected; on touch screens it is always shown.
export default function OptionGroup({ options, value, multiple = false, onChange, label, compact = false, className }) {
  const id = useId();
  const selected = multiple ? value || [] : value;
  const items = options.map(toItem);

  const toggle = (option) => {
    if (!multiple) return onChange(option);
    onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option]);
  };

  return (
    <div
      className={cn('grid grid-cols-1 gap-2.5', !compact && 'sm:grid-cols-2', compact && 'gap-2', className)}
      role={multiple ? 'group' : 'radiogroup'}
      aria-label={label}
    >
      {items.map((item, i) => {
        const isOn = multiple ? selected.includes(item.value) : selected === item.value;
        const stateProp = multiple ? { 'aria-pressed': isOn } : { role: 'radio', 'aria-checked': isOn };
        const descId = item.description ? `${id}-d${i}` : undefined;
        return (
          <motion.button
            key={item.value}
            type="button"
            onClick={() => toggle(item.value)}
            aria-describedby={descId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 12) * 0.03, duration: 0.3 }}
            whileTap={{ scale: 0.98 }}
            className={cn(
              'group flex gap-3 rounded-xl border bg-background text-left font-medium outline-none transition-[border-color,background-color,box-shadow] duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/40',
              compact ? 'min-h-11 px-3 py-2 text-sm' : 'min-h-14 px-4 py-3 text-[15px]',
              item.description ? 'items-start' : 'items-center',
              isOn
                ? 'border-primary bg-accent/70 shadow-[inset_0_0_0_1px_var(--primary)]'
                : 'hover:border-primary/40 hover:bg-steel'
            )}
            {...stateProp}
          >
            <span
              aria-hidden="true"
              className={cn(
                'grid size-5 shrink-0 place-items-center border-[1.5px] transition-colors duration-200',
                item.description && 'mt-0.5',
                multiple ? 'rounded-md' : 'rounded-full',
                isOn ? 'border-primary bg-primary text-white' : 'border-[#9db4b7] group-hover:border-primary/60'
              )}
            >
              <AnimatePresence>
                {isOn && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 28 }}
                  >
                    <Check className="size-3" strokeWidth={3.5} />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className="grid min-w-0 gap-0.5">
              <span>{item.label}</span>
              {item.description && (
                <span
                  id={descId}
                  className={cn(
                    'grid text-[13px] leading-snug font-normal text-muted-foreground transition-[grid-template-rows,opacity] duration-200',
                    isOn
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'grid-rows-[1fr] [@media(hover:hover)]:grid-rows-[0fr] [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:grid-rows-[1fr] [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-visible:grid-rows-[1fr] [@media(hover:hover)]:group-focus-visible:opacity-100'
                  )}
                >
                  <span className="overflow-hidden">{item.description}</span>
                </span>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
