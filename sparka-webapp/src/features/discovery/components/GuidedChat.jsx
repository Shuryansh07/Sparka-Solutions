'use client';

import { HelpCircle, Loader2, RotateCcw, Send } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@/shared/router';
import { Button } from '@/components/ui/button';
import { fieldBase } from '@/components/ui/input';
import { Bubble, ChatHeader, Typing } from '@/features/chat/components/ChatBubbles';
import { cn } from '@/lib/utils';
import ConsentFields from './ConsentFields';
import { NOT_PROVIDED, buildGuideSteps, formatAnswer, formatContact, selectedApps, validateContact, wordingFor } from '../lib/flow';
import QuestionInputs from './QuestionInputs';
import { useDiscoveryStore } from '../store/discovery.store';

// The scripted "Guide Me, as a chat" conversation: the approved Discovery questions, one per turn.
// Rendered inside the chat panel owned by ChatbotWidget.

const GREETING =
  'Hi! I’m the Sparka assistant. I’ll ask six quick questions (about 2–3 minutes) so our team can come prepared. Skip anything you like.';

// The Guide Me steps, with "contact" split into one chat turn per field.
function toChatSteps(steps) {
  return steps.flatMap((s) => {
    if (s.type === 'question') return [{ kind: 'question', id: s.question.id, question: s.question }];
    if (s.type === 'offer') return [{ kind: 'offer', id: 'offer' }];
    if (s.type === 'contact')
      return [
        { kind: 'name', id: 'name' },
        { kind: 'reach', id: 'reach' },
        { kind: 'company', id: 'company' },
      ];
    return [{ kind: 'review', id: 'review' }];
  });
}

// The question as the page words it: one application's own wording when only one is selected.
function questionWording(question, apps) {
  const own = question.perApp && apps.length === 1 ? question.byApp?.[apps[0].id] : null;
  return own ? { prompt: own.prompt, help: own.help || question.help } : wordingFor(question, apps);
}

function botText(step, apps) {
  switch (step.kind) {
    case 'question': {
      const { prompt, help } = questionWording(step.question, apps);
      return { text: prompt, help };
    }
    case 'offer':
      return {
        text: 'That’s enough for us to start researching.',
        help: 'Want to add a few optional details, like types, priorities, locations or budget? It takes about a minute.',
      };
    case 'name':
      return { text: 'Great. What’s your name?', help: 'A representative will follow up personally.' };
    case 'reach':
      return { text: 'What’s the best email or phone number to reach you?' };
    case 'company':
      return { text: 'And your company name?', help: 'Optional.' };
    default:
      return {
        text: 'Here’s what I heard. Look right?',
        help: 'A Sparka representative will contact you to recap. We never send an estimate before that conversation.',
      };
  }
}

function userText(step, { answers, contact, offerDeclined, library }) {
  switch (step.kind) {
    case 'question':
      return formatAnswer(step.question, answers[step.id], library) || NOT_PROVIDED;
    case 'offer':
      return offerDeclined ? 'No thanks, let’s continue' : 'Add a few more details';
    case 'name':
      return contact.name;
    case 'reach':
      return contact.email || contact.phone;
    case 'company':
      return contact.company || 'Skipped';
    default:
      return '';
  }
}

function isDone(step, answers, contact) {
  if (step.kind === 'question') return !!answers[step.id];
  if (step.kind === 'name') return !!contact.name?.trim();
  if (step.kind === 'reach') return !!(contact.email?.trim() || contact.phone?.trim());
  return false;
}

function BotMessage({ step, apps }) {
  const { text, help } = botText(step, apps);
  return (
    <Bubble from="bot">
      <p className="font-medium">{text}</p>
      {help && <p className="mt-1 text-[13px] text-muted-foreground">{help}</p>}
    </Bubble>
  );
}

function TextComposer({ placeholder, multiline, initial = '', onSend, error, required = true, inputType = 'text' }) {
  const [value, setValue] = useState(initial);
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);
  const send = (e) => {
    e?.preventDefault();
    if (required && !value.trim()) return;
    onSend(value.trim());
  };
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <form onSubmit={send} className="grid gap-1.5">
      <div className="flex items-end gap-2">
        <Tag
          ref={ref}
          type={multiline ? undefined : inputType}
          rows={multiline ? 2 : undefined}
          value={value}
          maxLength={4000}
          placeholder={placeholder || 'Type your answer…'}
          aria-invalid={!!error}
          aria-label="Your answer"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (multiline && e.key === 'Enter' && !e.shiftKey) send(e);
          }}
          className={cn(fieldBase, multiline ? 'max-h-32 min-h-11 resize-none py-2.5' : 'h-11')}
        />
        <Button type="submit" size="icon" className="size-11 shrink-0" disabled={required && !value.trim()}>
          <Send />
          <span className="sr-only">Send</span>
        </Button>
      </div>
      {error && <p className="text-[13px] text-destructive">{error}</p>}
    </form>
  );
}

// Answers go straight into the store as the visitor picks or types; Send moves on.
function QuestionComposer({ question, onNext, onSkip }) {
  const answer = useDiscoveryStore((s) => s.answers[question.id]);
  const markAnswer = useDiscoveryStore((s) => s.markAnswer);
  const unsure = answer?.status === 'unsure';
  const ready = answer?.status === 'answered' || unsure;

  return (
    <div className="grid gap-3">
      <div className="max-h-[42vh] overflow-y-auto pr-1">
        <QuestionInputs question={question} compact />
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <Button type="button" size="sm" disabled={!ready} onClick={onNext}>
          <Send /> Send
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onSkip}>
          Skip
        </Button>
        {!unsure && (
          <Button type="button" variant="ghost" size="sm" onClick={() => markAnswer(question.id, 'unsure')}>
            <HelpCircle /> I’m not sure
          </Button>
        )}
      </div>
    </div>
  );
}

function ReviewSummary({ chatSteps, data }) {
  const rows = chatSteps.filter((s) => s.kind === 'question' && data.answers[s.id]);
  const { contact, library, apps } = data;
  return (
    <Bubble from="bot">
      <dl className="grid gap-2">
        {rows.map((s) => (
          <div key={s.id}>
            <dt className="text-[12px] text-muted-foreground">{questionWording(s.question, apps).prompt}</dt>
            <dd className="font-medium whitespace-pre-line">{formatAnswer(s.question, data.answers[s.id], library)}</dd>
          </div>
        ))}
        <div>
          <dt className="text-[12px] text-muted-foreground">How we’ll reach you</dt>
          <dd className="font-medium">{formatContact(contact)}</dd>
        </div>
      </dl>
    </Bubble>
  );
}

export default function GuidedChat({ onClose, toggle }) {
  const navigate = useNavigate();
  const [pos, setPos] = useState(null);
  const [typing, setTyping] = useState(false);
  const [offerDeclined, setOfferDeclined] = useState(false);
  const [reachError, setReachError] = useState(null);
  const scrollRef = useRef(null);

  const s = useDiscoveryStore();
  const { library, libraryError, loadLibrary, answers, extended, contact, busy, error } = s;

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const chatSteps = useMemo(
    () => (library ? toChatSteps(buildGuideSteps(library, answers, extended)) : []),
    [library, answers, extended]
  );

  // Resume where an earlier session (chat or Guide Me page) left off.
  useEffect(() => {
    if (pos !== null || !chatSteps.length) return;
    const first = chatSteps.findIndex((st) => !isDone(st, answers, contact));
    setPos(first === -1 ? chatSteps.length - 1 : first);
  }, [chatSteps, pos, answers, contact]);

  const index = pos === null ? 0 : Math.min(pos, chatSteps.length - 1);
  const current = chatSteps[index];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [index, typing, error, reachError]);

  const advance = (to = index + 1) => {
    setTyping(true);
    setPos(to);
    setTimeout(() => setTyping(false), 450);
  };

  const skipQuestion = () => {
    s.markAnswer(current.id, 'skipped');
    advance();
  };

  const sendReach = (value) => {
    const isEmail = value.includes('@');
    const patch = isEmail ? { email: value, phone: '' } : { phone: value, email: '' };
    const errs = validateContact({ name: contact.name || 'x', ...patch });
    const msg = errs.email || errs.phone;
    if (msg) return setReachError(isEmail ? msg : errs.phone || 'Enter a valid email address or phone number.');
    setReachError(null);
    s.setContact(patch);
    advance();
  };

  const restart = () => {
    s.reset();
    setOfferDeclined(false);
    setReachError(null);
    setPos(0);
  };

  const onSubmit = async () => {
    if (await s.submit('guide')) {
      onClose();
      setPos(null);
      setOfferDeclined(false);
      navigate('/discovery/thanks');
    }
  };

  const apps = selectedApps(library, answers);
  const data = { answers, contact, offerDeclined, library, apps };

  return (
    <>
      <ChatHeader
        subtitle="Guide Me, as a chat"
        toggle={toggle}
        onClose={onClose}
        actions={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-white hover:bg-white/10 hover:text-white"
            onClick={restart}
            title="Start over"
          >
            <RotateCcw className="size-4" />
            <span className="sr-only">Start over</span>
          </Button>
        }
      />

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        <Bubble from="bot">{GREETING}</Bubble>

        {libraryError && (
          <Bubble from="bot">
            <p>Sorry, I couldn’t load the questions. {libraryError}</p>
            <Button type="button" size="sm" className="mt-2" onClick={loadLibrary}>
              Try again
            </Button>
          </Bubble>
        )}
        {!library && !libraryError && <Typing />}

        {library &&
          chatSteps.slice(0, index).map((st) => (
            <div key={st.id} className="space-y-3">
              <BotMessage step={st} apps={apps} />
              <Bubble from="user">{userText(st, data)}</Bubble>
            </div>
          ))}

        {library && current && (typing ? <Typing /> : <BotMessage step={current} apps={apps} />)}
        {library && current?.kind === 'review' && !typing && <ReviewSummary chatSteps={chatSteps} data={data} />}
        {error && <Bubble from="bot">{error}</Bubble>}
      </div>

      {library && current && !typing && (
        <div className="border-t bg-background px-4 py-3">
          {current.kind === 'question' && (
            <QuestionComposer key={current.id} question={current.question} onNext={() => advance()} onSkip={skipQuestion} />
          )}
          {current.kind === 'offer' && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  // Extended questions take the offer's place, so stay on this index.
                  s.setExtended(true);
                  advance(index);
                }}
              >
                Add a few more details
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setOfferDeclined(true);
                  advance();
                }}
              >
                No thanks, continue
              </Button>
            </div>
          )}
          {current.kind === 'name' && (
            <TextComposer
              key="name"
              placeholder="Your name"
              initial={contact.name}
              onSend={(v) => {
                s.setContact({ name: v });
                advance();
              }}
            />
          )}
          {current.kind === 'reach' && (
            <TextComposer
              key="reach"
              placeholder="you@company.com or phone"
              initial={contact.email || contact.phone}
              error={reachError}
              onSend={sendReach}
            />
          )}
          {current.kind === 'company' && (
            <div className="grid gap-1">
              <TextComposer
                key="company"
                placeholder="Company"
                initial={contact.company}
                onSend={(v) => {
                  s.setContact({ company: v });
                  advance();
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-fit"
                onClick={() => {
                  s.setContact({ company: '' });
                  advance();
                }}
              >
                Skip
              </Button>
            </div>
          )}
          {current.kind === 'review' && (
            <div className="flex flex-wrap gap-2">
              <ConsentFields className="mb-1 w-full" />
              <Button type="button" variant="spark" onClick={onSubmit} disabled={busy || !contact.consent}>
                {busy ? <Loader2 className="animate-spin" /> : <Send />} Send to Sparka
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onClose();
                  navigate('/discovery/guide');
                }}
              >
                Edit answers
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
