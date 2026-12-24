# Sparka Solutions - Website & Discovery (Phase 1)

Next.js 15 site and API on **Zoho Catalyst Slate**, plus the chat assistant on **Zoho Catalyst AppSail**
(Slate buffers streamed responses, so chat needs AppSail).

```
sparka/
├── catalyst.json            Both apps: `catalyst deploy` here deploys the site to Slate and chat to AppSail
├── sparka-webapp/           Next.js 15 (App Router) site and API  →  Slate "sparka-next"
│   ├── public/images/       Brand logo and fleet photography
│   ├── src/
│   │   ├── app/             Pages, plus api/ route handlers
│   │   ├── features/        home · solutions · discovery · contact · legal · not-found (UI)
│   │   ├── shared/          api/ (axios client) · router/ · layout/ · components/ · store/ · styles/
│   │   └── server/          Server-only code, shared with chat-service
│   │       ├── config/ · core/ (errors, validation, rate limit, admin auth) · http/ (route handler)
│   │       ├── repositories/ catalyst (Data Store: rate limits only)
│   │       ├── integrations/ zoho-crm/ (Web-to-Lead form) · openai/
│   │       └── modules/     discovery · consultation · submissions · products · chat
│   └── test/                node:test suite (`npm test`)
└── chat-service/            Chat assistant API (Express, streams replies)  →  AppSail "sparka-api"
    ├── src/                 app.js (routes) · server.js (entry); imports ../sparka-webapp/src/server
    ├── test/                Chat route tests (`npm test`)
    ├── build.mjs            Bundles src + shared server code into dist/server.js (`npm run build`)
    ├── app-config.json      AppSail config + env vars (gitignored; copy app-config.example.json)
    └── .catalystignore      Keeps src, tests and esbuild out of the AppSail upload
```

Chat runs on AppSail because Slate buffers streamed responses and cuts requests at about 30 seconds.

## Run locally

```bash
cd sparka-webapp && npm install && npm run dev       # site + API, http://localhost:3000
cd chat-service && npm install && npm run build && npm start   # chat API, http://localhost:9000
```

The site's settings live in one file, `sparka-webapp/.env` (gitignored). For local testing leave the
`ZOHO_WEBFORM_*` keys blank, so no Lead reaches Zoho CRM. The code knows it runs on Catalyst from the `x-zc-*`
headers Slate and AppSail add to each request; locally they are missing, so rate limits are off and the chat's
product catalog is empty. Point `CHAT_API_BASE` at the chat API you want the site to use.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Status |
| GET | `/api/discovery/questions` | Management-approved question library |
| POST | `/api/discovery/organize` | Organize free text into suggested fields (customer confirms) |
| POST | `/api/discovery/submissions` | Submit Guide Me / Describe |
| POST | `/api/consultations` | Let's Talk request |
| GET | `/api/chat/status` | Whether the product assistant is configured (`{ enabled }`) (AppSail) |
| POST | `/api/chat` | Product assistant: send `{ messages }`, receive a Server-Sent Events stream (`text`, `products`, `lead`, `error`, `done`) (AppSail) |

Submissions are not stored: each one is sent straight to Zoho CRM. If Zoho does not take the Lead, the
customer gets `424` with a message to try again (Slate replaces the body of every 5xx response).

## Product assistant

The chat widget's **Ask a question** mode is an AI assistant that searches the product catalog and hands interested visitors to a representative (it creates a normal submission with route `chat`, so the CRM Lead is created as for the other paths). The **Guided questions** mode is the scripted Discovery chat and is also the fallback whenever the assistant is unavailable.

- **Powered by** OpenAI's Responses API with `store: false` (chats are not kept on OpenAI's side). Set `OPENAI_API_KEY` and `CHAT_MODEL` (an OpenAI model ID from your account's model list). Chat is on whenever both are set. To change model, change `CHAT_MODEL` and restart; if a non-reasoning model rejects requests, set `CHAT_ENCRYPTED_REASONING=false`.
- **No prices, by design.** Price and cost fields are never read from the CRM, and the assistant is instructed never to quote prices or estimates, matching the rule below.
- **Limits:** 1,000 characters per message, the last 20 messages of history, 6 model calls per turn, 20 messages per 10 minutes per IP.

### Product catalog

Products come from the Zoho CRM **Products** module (`sparka-webapp/src/server/modules/products/catalog.service.js`). The assistant sees only products with **Product Active** checked and **Product Status = Approved**, and only these fields: Product Name, Product Code, Manufacturer, Product Category, Product Description (or Description), Key Features / Benefits, Compatibility / Supported Vehicles, Installation Required and Subscription Required. The catalog is shared through the Catalyst Cache (default segment; set `config.cache.segmentId` for a named one) for 30 minutes, split over several keys because one cache value holds about 16,000 characters, and each server also keeps its own copy for 5 minutes. CRM edits show up within about 35 minutes; if the cache is unavailable the catalog is read from the CRM directly.

## Deploy to Catalyst

1. `npm i -g zcatalyst-cli`, then `catalyst login`, and `npm install` in both `sparka-webapp/` and `chat-service/`.
2. **Data Store**: create the table `RateLimits` (limit_key, expires_at, count). See
   `sparka-webapp/src/server/repositories/catalyst.repository.js`. It is the only table the site uses.
   **Connections**: the Zoho CRM connection with link name `zohocrm` (see Zoho CRM below).
3. **Site settings (Slate)**: set the variables from `sparka-webapp/.env` as Environment Variables on the `sparka-next`
   app (Zoho webform keys, `OPENAI_API_KEY`, `CHAT_MODEL`, `CHAT_API_BASE=<AppSail URL>/api`).
4. **Chat settings (AppSail)**: copy `chat-service/app-config.example.json` to `chat-service/app-config.json` and fill in
   `OPENAI_API_KEY` and the Zoho webform keys. It is gitignored and must never be committed. Each deploy replaces the
   AppSail env vars with its contents.
5. From the repository root: `catalyst deploy`. It deploys the site to Slate (built there) and chat to AppSail (built
   first by the `predeploy` script in `app-config.json`). One side only: `catalyst deploy --only slate` or
   `catalyst deploy --only appsail`.

## Zoho CRM

**Leads** are created through the Zoho CRM **Web-to-Lead form** ("Inquiry"). Set `ZOHO_WEBFORM_XNQSJSDP` and `ZOHO_WEBFORM_XMIWTLD` from the hidden inputs of the generated form code; leave them blank to skip CRM. Every Lead gets Lead Source `Website`. Zoho only saves fields that are on the webform: when you add fields in the webform builder, regenerate the code and add each input name to `WEBFORM_FIELDS` in `sparka-webapp/src/server/integrations/zoho-crm/webform.js` (the Lead values are built in `crm.service.js` and `lead-fields.js`). The webform does not return the Lead ID; the Discovery reference is in the Lead's Description. Use a CRM workflow rule on new website Leads to create the representative task.

**Products** are read through the Zoho CRM API (v8, `www.zohoapis.com`), authorized by the Catalyst **Connection** with link name `zohocrm` (Catalyst console > Connections; scopes `ZohoCRM.modules.products.READ` and `ZohoCRM.coql.READ`). Catalyst stores and refreshes the OAuth token. The connection only works on Catalyst (Slate/AppSail supply the credentials with each request), so locally the catalog is empty. Code: `client.js` in the same folder.

## Notes

- The website never sends estimates or proposals. A representative recaps with the customer first (set up a CRM workflow rule on new website Leads to create that task).
- To change the question library (`sparka-webapp/src/server/modules/discovery/data/question-library.json`), management must approve it. Guide Me asks at most 7 questions plus optional extended ones.
- The fleet photos came from the prototype and are low resolution. Replace them with final photography before launch.
