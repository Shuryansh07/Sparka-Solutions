import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { discoveryApi } from '../api/discovery.api';
import { isEmptyValue, visibleAnswers } from '../lib/flow';

const emptyContact = {
  name: '',
  company: '',
  email: '',
  phone: '',
  location: '',
  preferredContact: '',
  bestTime: '',
  // Consent to be contacted about this request (required), and a separate marketing opt-in.
  consent: false,
  marketingOptIn: false,
};

const initialData = () => ({
  answers: {},
  step: 0,
  extended: false,
  narrative: '',
  organized: null,
  describeStage: 'write',
  contact: { ...emptyContact },
  talk: { method: 'phone', topic: '' },
});

export const useDiscoveryStore = create(
  persist(
    (set, get) => ({
      ...initialData(),
      receipt: null,
      library: null,
      libraryError: null,
      busy: false,
      transcribing: false,
      error: null,
      fieldErrors: {},

      hasProgress: () => {
        const s = get();
        return Object.keys(s.answers).length > 0 || s.narrative.trim().length > 0;
      },

      loadLibrary: async () => {
        if (get().library) return;
        try {
          set({ library: await discoveryApi.getQuestions(), libraryError: null });
        } catch (err) {
          set({ libraryError: err.message });
        }
      },

      // Choosing or typing an answer. The note (Other text, setup details) stays unless replaced.
      setAnswer: (id, value, note) =>
        set((s) => {
          const answers = { ...s.answers };
          const prev = answers[id];
          if (isEmptyValue(value)) {
            delete answers[id];
            return { answers };
          }
          const kept = note !== undefined ? note : prev?.status === 'answered' ? prev.note : undefined;
          answers[id] = kept === undefined ? { status: 'answered', value } : { status: 'answered', value, note: kept };
          return { answers };
        }),

      // Text for an answer's note: Other, setup details, or the "I'm not sure" explanation.
      setNote: (id, note) =>
        set((s) => (s.answers[id] ? { answers: { ...s.answers, [id]: { ...s.answers[id], note } } } : {})),

      // "skipped", or "unsure" (keeps what was typed in an earlier "I'm not sure").
      markAnswer: (id, status) =>
        set((s) => {
          const prev = s.answers[id];
          const answer =
            status === 'unsure'
              ? { status, value: null, note: prev?.status === 'unsure' ? prev.note || '' : '' }
              : { status, value: null };
          return { answers: { ...s.answers, [id]: answer } };
        }),

      clearAnswer: (id) =>
        set((s) => {
          const answers = { ...s.answers };
          delete answers[id];
          return { answers };
        }),
      setStep: (step) => set({ step: Math.max(0, step), error: null }),
      setExtended: (extended) => set({ extended }),
      setNarrative: (narrative) => set({ narrative }),
      setDescribeStage: (describeStage) => set({ describeStage, error: null }),
      setOrganized: (patch) => set((s) => ({ organized: { ...(s.organized || {}), ...patch } })),
      setContact: (patch) =>
        set((s) => ({
          contact: { ...s.contact, ...patch },
          fieldErrors: Object.fromEntries(Object.entries(s.fieldErrors).filter(([k]) => !(k in patch))),
        })),
      setTalk: (patch) => set((s) => ({ talk: { ...s.talk, ...patch } })),
      setFieldErrors: (fieldErrors) => set({ fieldErrors }),
      clearError: () => set({ error: null }),

      organizeNarrative: async () => {
        set({ busy: true, error: null });
        try {
          const { contact: found, ...organized } = await discoveryApi.organize(get().narrative);
          // Details the customer gave about themselves fill "How can we reach you?", but never
          // overwrite something they already typed there.
          const contact = { ...get().contact };
          for (const [key, value] of Object.entries(found || {})) {
            if (value && key in contact && !String(contact[key] || '').trim()) contact[key] = value;
          }
          set({ organized, contact, describeStage: 'review', busy: false });
          return true;
        } catch (err) {
          set({ error: err.message, busy: false });
          return false;
        }
      },

      // Voice notes: transcribe the recording, add the text to the notes (the audio itself is
      // not kept), then organize as usual.
      transcribeAndOrganize: async (audio) => {
        set({ transcribing: true, error: null });
        let text;
        try {
          ({ text } = await discoveryApi.transcribe(audio));
        } catch (err) {
          set({ error: err.message, transcribing: false });
          return false;
        }
        const current = get().narrative.trim();
        set({ narrative: current ? `${current}\n\n${text}` : text, transcribing: false });
        return get().organizeNarrative();
      },

      setError: (error) => set({ error }),

      submit: async (route) => {
        const s = get();
        set({ busy: true, error: null, fieldErrors: {} });
        try {
          const receipt =
            route === 'talk'
              ? await discoveryApi.requestConsultation({ contact: s.contact, method: s.talk.method, topic: s.talk.topic })
              : await discoveryApi.submit({
                  route,
                  answers: route === 'guide' ? visibleAnswers(s.library, s.answers, s.extended) : undefined,
                  narrative: route === 'describe' ? s.narrative : undefined,
                  organized: route === 'describe' ? s.organized : undefined,
                  contact: s.contact,
                });
          set({ ...initialData(), receipt, busy: false });
          return receipt;
        } catch (err) {
          set({ error: err.message, fieldErrors: err.details || {}, busy: false });
          return null;
        }
      },

      reset: () => set({ ...initialData(), error: null, fieldErrors: {} }),
    }),
    {
      name: 'sparka-discovery',
      // Next renders this page on the server first; Providers rehydrates after mount so the
      // first client render matches the server HTML.
      skipHydration: true,
      // Version 2: Guide Me by application. Answers saved by the earlier fleet-only
      // questions no longer fit, so an older save starts fresh.
      version: 2,
      migrate: () => ({}),
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        answers: s.answers,
        step: s.step,
        extended: s.extended,
        narrative: s.narrative,
        organized: s.organized,
        describeStage: s.describeStage,
        // Consent is never kept in the browser: the customer confirms it each time they send.
        contact: { ...s.contact, consent: false, marketingOptIn: false },
        talk: s.talk,
        receipt: s.receipt,
      }),
    }
  )
);
