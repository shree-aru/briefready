# Optional server mode

The packaged demo runs the local rules engine. An optional second pass is available in the server build for unusual vocabulary. Use it only on a trusted, access-controlled deployment with permission to process the client's message.

Create a local ignored file named `.env.local` with these values. Use your own server-side key and never expose the key in a NEXT_PUBLIC variable.

```dotenv
NEXT_PUBLIC_OPTIONAL_AI=1
GROQ_API_KEY=replace_with_server_key
GROQ_MODEL=openai/gpt-oss-20b
```

Run `npm run build` and then `npm start`. The server build registers pages/api/suggest.ts. Use **Check for missed details with Groq** to opt in for one message. The original text goes to your Next.js server and then to the [Groq chat API](https://console.groq.com/docs/api-reference). Provider policy may permit retention in some circumstances. Review [data controls](https://console.groq.com/docs/your-data) and [limits](https://console.groq.com/docs/rate-limits) before use. Suggestions must be valid and match the text. They begin as unclear in the selection dialog and never automatically become commitments.

The server has no application-level prompt logging. It limits each instance to three requests per minute, uses an 8.5 second timeout per provider attempt, retries once on transient failure and skips retries on provider 4xx errors. A shared rate limiter, authentication and billing controls are needed before offering this optional endpoint publicly. No live provider inference was used for validation. Remove the environment file and rebuild to return to static mode. Static export warns that API routes are disabled, which is intentional.
