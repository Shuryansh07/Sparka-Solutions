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
│   │       ├── repositories/ memory (local JSON file) | catalyst (Data Store: drafts, products, rate limits)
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

The site's settings live in one file, `sparka-webapp/.env` (gitignored). For local testing set `STORE_DRIVER=memory`
and leave the `ZOHO_WEBFORM_*` keys blank, so no Lead reaches Zoho CRM. Point `NEXT_PUBLIC_CHAT_API_BASE` at the
chat API you want the site to use.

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
| GET | `/api/admin/products` | Full product catalog (header `x-admin-key`) |
| POST | `/api/admin/products/import` | Import or update up to 500 products by SKU (header `x-admin-key`) |

Submissions are not stored: each one is sent straight to Zoho CRM. If Zoho does not take the Lead, the
customer gets `424` with a message to try again (Slate replaces the body of every 5xx response).

## Product assistant

The chat widget's **Ask a question** mode is an AI assistant that searches the product catalog and hands interested visitors to a representative (it creates a normal submission with route `chat`, so the CRM Lead is created as for the other paths). The **Guided questions** mode is the scripted Discovery chat and is also the fallback whenever the assistant is unavailable.

- **Powered by** OpenAI's Responses API with `store: false` (chats are not kept on OpenAI's side). Set `OPENAI_API_KEY` and `CHAT_MODEL` (an OpenAI model ID from your account's model list). Chat stays off until both are set; `CHAT_ENABLED=false` switches it off. To change model, change `CHAT_MODEL` and restart; if a non-reasoning model rejects requests, set `CHAT_ENCRYPTED_REASONING=false`.
- **No prices, by design.** Products have no price field and the assistant is instructed never to quote prices or estimates, matching the rule below.
- **Limits:** 1,000 characters per message, the last 20 messages of history, 6 model calls per turn, 20 messages per 10 minutes per IP.

### Product catalog

Locally, the catalog starts from placeholder products in `sparka-webapp/src/server/modules/products/data/products.seed.json`. In production, create a Data Store table **`Products`** with columns `sku` (varchar 64, unique), `category` (varchar 60), `active` (boolean) and `payload` (text), then import real products:

```bash
curl -X POST "$API/api/admin/products/import" \
  -H "x-admin-key: $ADMIN_API_KEY" -H "Content-Type: application/json" \
  -d '{"products":[
    {"sku":"CAM-100","name":"Dual dash cam","brand":"Acme","category":"Cameras & Safety",
     "summary":"Road + cab camera","description":"...","specs":{"Channels":"2"},
     "vehicleTypes":["Light-duty vans / pickups"],"tags":["dash cam"]},
    {"sku":"GPS-200","name":"Plug-in GPS tracker","category":"GPS & Telematics","summary":"Live location and trips"}
  ]}'
```

`category` must be one of the approved categories in the question library; `vehicleTypes` must use the question library's vehicle types. Rows that fail validation are reported back in `rejected` and the rest are imported. Set `"active": false` to hide a product. The API caches the catalog for 5 minutes (an import clears the cache).

## Deploy to Catalyst

1. `npm i -g zcatalyst-cli`, then `catalyst login`, and `npm install` in both `sparka-webapp/` and `chat-service/`.
2. **Data Store**: create tables `Products` (sku, category, active, payload), `DiscoveryDrafts` (token, expires_at,
   payload) and `RateLimits` (limit_key, expires_at, count). See `sparka-webapp/src/server/repositories/catalyst.repository.js`.
3. **Site settings (Slate)**: set the variables from `sparka-webapp/.env` as Environment Variables on the `sparka-next`
   app (`STORE_DRIVER=catalyst`, Zoho webform keys, `ADMIN_API_KEY`, `NEXT_PUBLIC_CHAT_API_BASE=<AppSail URL>/api`).
4. **Chat settings (AppSail)**: copy `chat-service/app-config.example.json` to `chat-service/app-config.json` and fill in
   `OPENAI_API_KEY` and the Zoho webform keys. It is gitignored and must never be committed. Each deploy replaces the
   AppSail env vars with its contents.
5. From the repository root: `catalyst deploy`. It deploys the site to Slate (built there) and chat to AppSail (built
   first by the `predeploy` script in `app-config.json`). One side only: `catalyst deploy --only slate` or
   `catalyst deploy --only appsail`.

## Zoho CRM

Leads are created through the Zoho CRM **Web-to-Lead form** (no API credentials). Set `ZOHO_WEBFORM_XNQSJSDP` and `ZOHO_WEBFORM_XMIWTLD` from the hidden inputs of the generated form code; leave them blank to skip CRM. Zoho only saves fields that are on the webform: when you add fields in the webform builder, regenerate the code and add each input name to `WEBFORM_FIELDS` in `sparka-webapp/src/server/integrations/zoho-crm/webform.js` (the Lead values are built in `crm.service.js` and `lead-fields.js`). The webform cannot create Notes or Tasks, and does not return the Lead ID; use a CRM workflow rule on new website Leads to create the representative task.

## Notes

- The website never sends estimates or proposals. A representative recaps with the customer first (set up a CRM workflow rule on new website Leads to create that task).
- To change the question library (`sparka-webapp/src/server/modules/discovery/data/question-library.json`), management must approve it. Guide Me asks at most 7 questions plus optional extended ones.
- The fleet photos came from the prototype and are low resolution. Replace them with final photography before launch.
