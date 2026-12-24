// AI features (chat assistant, organizer) are always on; they only need an OpenAI key and a model ID.
export function chatConfig(env) {
  const apiKey = env.OPENAI_API_KEY || '';
  const model = env.CHAT_MODEL || '';
  return {
    apiKey,
    model,
    enabled: Boolean(apiKey && model),
    // Reasoning models need their encrypted reasoning passed back when store is false.
    // Set CHAT_ENCRYPTED_REASONING=false if the chosen model rejects it.
    encryptedReasoning: env.CHAT_ENCRYPTED_REASONING !== 'false',
  };
}

// Leads: Zoho CRM Web-to-Lead form ("Inquiry"): the hidden xnQsjsdp / xmIwtLD values from the
// generated form code. Both blank = leads are skipped (use that for local testing).
const webform = {
  url: process.env.ZOHO_WEBFORM_URL || 'https://crm.zoho.com/crm/WebToLeadForm',
  xnQsjsdp: process.env.ZOHO_WEBFORM_XNQSJSDP || '',
  xmIwtLD: process.env.ZOHO_WEBFORM_XMIWTLD || '',
  returnUrl: process.env.ZOHO_WEBFORM_RETURN_URL || 'https://sparka-solution.onslate.com/',
};

export const config = {
  chat: chatConfig(process.env),
  // AppSail injects X_ZOHO_CATALYST_LISTEN_PORT; PORT is the local fallback.
  port: Number(process.env.X_ZOHO_CATALYST_LISTEN_PORT || process.env.PORT || 9000),
  env: process.env.NODE_ENV || 'development',
  zoho: { webform, leadsEnabled: Boolean(webform.xnQsjsdp && webform.xmIwtLD) },
  crm: {
    // Products are read through the Catalyst Connection, which only works on Catalyst.
    connection: 'zohocrm', // Connection Link Name in Catalyst console > Connections
    apiBase: 'https://www.zohoapis.com', // US data center (crm.zoho.com)
  },
  cache: {
    // Catalyst Cache segment for the shared product catalog (Catalyst console > Cache).
    // null = the project's default segment; put a segment ID here to use a named one.
    segmentId: null,
  },
};
