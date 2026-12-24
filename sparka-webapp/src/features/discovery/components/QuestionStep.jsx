'use client';

import { Info, MessageSquare } from 'lucide-react';
import { Link } from '@/shared/router';
import { otherApplicationOnly, selectedApps, wordingFor } from '../lib/flow';
import { useDiscoveryStore } from '../store/discovery.store';
import QuestionInputs from './QuestionInputs';

export default function QuestionStep({ question }) {
  const library = useDiscoveryStore((s) => s.library);
  const answers = useDiscoveryStore((s) => s.answers);
  const answer = answers[question.id];
  const apps = selectedApps(library, answers);
  // Split questions with one application selected use that application's own wording.
  const own = question.perApp && apps.length === 1 ? question.byApp?.[apps[0].id] : null;
  const { prompt, help } = own ? { prompt: own.prompt, help: own.help || question.help } : wordingFor(question, apps);

  return (
    <div className="grid gap-6">
      <div>
        <h2 id={`q-${question.id}`} className="type-wide text-[clamp(22px,2.6vw,30px)] leading-tight font-bold">
          {prompt}
        </h2>
        {help && <p className="mt-2 text-muted-foreground">{help}</p>}
      </div>

      {question.id === 'objective' && otherApplicationOnly(library, answers) && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-secondary px-3 py-2.5 text-sm text-muted-foreground">
          <MessageSquare className="size-4 shrink-0 text-primary" aria-hidden="true" />
          Something we don’t list? A person will review it with you.
          <Link to="/discovery/talk" className="font-medium text-primary underline-offset-4 hover:underline">
            Talk to a person
          </Link>
        </p>
      )}

      {answer?.status === 'skipped' && (
        <p className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm text-muted-foreground">
          <Info className="size-4 shrink-0" aria-hidden="true" />
          You skipped this. Choose an answer to change it.
        </p>
      )}

      <QuestionInputs question={question} />
    </div>
  );
}
