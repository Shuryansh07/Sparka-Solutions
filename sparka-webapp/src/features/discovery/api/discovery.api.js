import { api } from '../../../shared/api/client';

export const discoveryApi = {
  getQuestions: () => api.get('/discovery/questions').then((r) => r.data),
  organize: (text) => api.post('/discovery/organize', { text }).then((r) => r.data),
  // Raw audio upload; Content-Type is the recording's MIME type (e.g. audio/webm).
  transcribe: (audio) =>
    api
      .post('/discovery/transcribe', audio, { headers: { 'Content-Type': audio.type || 'audio/webm' }, timeout: 90000 })
      .then((r) => r.data),
  submit: (payload) => api.post('/discovery/submissions', payload).then((r) => r.data),
  requestConsultation: (payload) => api.post('/consultations', payload).then((r) => r.data),
};
