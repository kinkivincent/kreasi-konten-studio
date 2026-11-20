# Gemini API setup (server-side only)

The app calls the Gemini Developer API from `src/lib/ai-tasks.server.ts`.
The secret is received by the Cloudflare Worker `fetch` handler and copied to a
server-only module. It is never returned to browser code.

## Lovable deployment

1. Open Lovable project settings and find the server-side Secrets / Environment Variables area.
2. Add a secret named `GEMINI_API_KEY` and paste the key from Google AI Studio as its value.
3. Do not add `VITE_` to the name. Never paste the key into chat, source code, or GitHub.
4. Deploy the project, then test one generation first. The default model is `gemini-3.1-flash-lite`.

Optional server-side variable: `GEMINI_MODEL`. Leave it unset unless you intentionally want another model available to your Gemini API key.

## Local development

Create `.dev.vars` in the project root (this file is ignored by Git):

```dotenv
GEMINI_API_KEY="paste-your-key-here"
```

Run the development server. Never share or commit `.dev.vars`.

## Cost and quota

This code does not enable billing or make a payment. Google lists Gemini 3.1 Flash-Lite as having free-tier text input and output. Free-tier rate limits apply; a 429 response means the current quota/rate limit has been reached. Do not add a payment method just to test this project.

## Output checks

The API key is sent in the `x-goog-api-key` header from the server. The app requests structured JSON with `responseJsonSchema`, parses the response, and validates it locally before returning it to the workflow.
