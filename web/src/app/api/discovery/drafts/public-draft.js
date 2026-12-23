// Only the fields a page needs to resume; timestamps tell it how long the save lasts.
export const publicDraft = ({ token, route, step, extended, answers, narrative, organized, contact, updatedAt, expiresAt }) => ({
  token,
  route,
  step,
  extended,
  answers,
  narrative,
  organized,
  contact,
  updatedAt,
  expiresAt,
});
