'use client';

import { HelpCircle, Undo2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import Field from '@/shared/components/Field';
import LocationPicker from '@/shared/components/LocationPicker';
import OptionGroup from '@/shared/components/OptionGroup';
import { cn } from '@/lib/utils';
import { OTHER, questionFor, selectedApps, wordingFor } from '../lib/flow';
import { useDiscoveryStore } from '../store/discovery.store';
import DictationButton, { appendTranscript } from './DictationButton';

const MAX_ANSWER = 4000;
const MAX_NOTE = 1000;

const reveal = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.22 },
};

// A text box with "Hold to talk"-style dictation underneath.
function SpokenField({ label, placeholder, value, onChange, multiline = true, maxLength = MAX_ANSWER, compact, autoFocus }) {
  const [voiceError, setVoiceError] = useState(null);
  return (
    <div className="grid gap-2">
      <Field
        as={multiline ? 'textarea' : 'input'}
        label={label}
        placeholder={placeholder}
        value={value || ''}
        maxLength={maxLength}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground" aria-live="polite">
          {voiceError ? (
            <span className="font-medium text-destructive">{voiceError}</span>
          ) : compact ? null : (
            'Prefer to talk? Tap the mic, speak, then tap again to stop.'
          )}
        </p>
        <DictationButton
          onError={setVoiceError}
          onText={(text) => onChange(appendTranscript(value || '', text, { multiline, maxLength }))}
        />
      </div>
    </div>
  );
}

// The input for one question, or for one application's part of a perApp question.
function PartInput({ question, value, note, onChange, compact, wording }) {
  const { prompt, placeholder } = wording || question;
  const setValue = (next) => onChange(next, note);
  const setNote = (next) => onChange(value, next);

  if (question.type === 'single' || question.type === 'multi') {
    const multiple = question.type === 'multi';
    const values = [].concat(value ?? []);
    const showOther = question.other && values.includes(OTHER);
    const showDetail = question.detail && question.detail.showFor.includes(value);
    const extra = showOther ? question.other : showDetail ? question.detail : null;
    return (
      <div className="grid gap-3">
        <OptionGroup
          label={prompt}
          options={question.options}
          multiple={multiple}
          value={multiple ? values : value || ''}
          compact={compact}
          onChange={setValue}
        />
        <AnimatePresence initial={false}>
          {extra && (
            <motion.div key="extra" {...reveal} className="overflow-hidden">
              <div className="pt-1">
                <Field
                  as={showDetail ? 'textarea' : 'input'}
                  label={extra.label}
                  optional
                  placeholder={extra.placeholder}
                  maxLength={MAX_NOTE}
                  value={note || ''}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  if (question.type === 'locations') {
    return <LocationPicker multiple stacked={compact} label="Locations" optional value={value || ''} onChange={setValue} />;
  }

  return (
    <SpokenField
      label="Your answer"
      placeholder={placeholder}
      value={value}
      multiline={question.type === 'textarea'}
      compact={compact}
      onChange={setValue}
    />
  );
}

// "I'm not sure": instead of choosing, the customer says it in their own words.
function UnsureInput({ question, note, compact }) {
  const setNote = useDiscoveryStore((s) => s.setNote);
  const clearAnswer = useDiscoveryStore((s) => s.clearAnswer);
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="grid gap-3">
      <p className="flex items-start gap-2 rounded-lg bg-secondary px-3 py-2.5 text-sm text-muted-foreground">
        <HelpCircle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        Not sure? No problem. Tell us what you know in your own words, or leave it blank and a representative will ask.
      </p>
      <SpokenField
        label="In your own words"
        placeholder="e.g., We’re still deciding. It depends on what our budget allows next quarter."
        value={note}
        compact={compact}
        autoFocus
        onChange={(text) => setNote(question.id, text)}
      />
      <button
        type="button"
        onClick={() => clearAnswer(question.id)}
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:underline"
      >
        <Undo2 className="size-3.5" aria-hidden="true" /> Choose an answer instead
      </button>
    </motion.div>
  );
}

// Everything the customer can enter for one question. perApp questions get one section
// per selected application; their answers are kept separate by application.
export default function QuestionInputs({ question, compact = false }) {
  const library = useDiscoveryStore((s) => s.library);
  const answers = useDiscoveryStore((s) => s.answers);
  const setAnswer = useDiscoveryStore((s) => s.setAnswer);
  const answer = answers[question.id];
  const apps = selectedApps(library, answers);

  if (answer?.status === 'unsure') return <UnsureInput question={question} note={answer.note} compact={compact} />;

  const answered = answer?.status === 'answered';

  if (question.perApp) {
    const values = answered ? answer.value || {} : {};
    const notes = answered ? answer.note || {} : {};
    const single = apps.length === 1;
    return (
      <div className={cn('grid', compact ? 'gap-4' : 'gap-8')}>
        {apps.map((app) => {
          const part = questionFor(question, app.id);
          return (
            <section key={app.id} className="grid gap-3" aria-label={app.label}>
              {!single && (
                <div>
                  <span className="text-[12px] font-semibold tracking-[0.08em] text-primary uppercase">{app.label}</span>
                  <h3 className={cn('font-semibold', compact ? 'text-sm' : 'text-[17px]')}>{part.prompt}</h3>
                  {/* Only an application's own help: the shared help is already under the heading. */}
                  {question.byApp?.[app.id]?.help && !compact && (
                    <p className="text-sm text-muted-foreground">{question.byApp[app.id].help}</p>
                  )}
                </div>
              )}
              <PartInput
                question={part}
                value={values[app.id]}
                note={notes[app.id]}
                compact={compact}
                onChange={(v, n) => setAnswer(question.id, { ...values, [app.id]: v }, { ...notes, [app.id]: n })}
              />
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <PartInput
      question={question}
      wording={wordingFor(question, apps)}
      value={answered ? answer.value : undefined}
      note={answered ? answer.note : undefined}
      compact={compact}
      onChange={(v, n) => setAnswer(question.id, v, n)}
    />
  );
}
