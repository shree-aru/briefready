# BriefReady 4.0

[![Open live demo on GitHub Pages](docs/live-demo.svg)](https://shree-aru.github.io/briefready/)

**GitHub Pages** · [https://shree-aru.github.io/briefready/](https://shree-aru.github.io/briefready/)

[**Open the Scope Change demo ↗**](https://shree-aru.github.io/briefready/?sample=scope-change) · [Walkthrough](#try-scope-lock) · [Development](#development) · [Privacy](#privacy-and-limits)

**If they didn’t say it, we won’t assume it.**

BriefReady helps freelancers and small teams turn client messages into an editable project brief before quoting a price. Check what the client actually asked for, send focused follow-up questions and review new work before it reaches your checklist.

Built by **CypherSquad**. The GitHub Pages app runs in your browser without an account, database or API key.

![BriefReady highlights the client's original words beside one confirmed deliverable, two unclear phrases and six missing decisions.](docs/review.jpeg)

## Try a scope swap

Open the [website example](https://shree-aru.github.io/briefready/?sample=scope-change), select **Review request** and lock the original scope. Under **Add reply**, choose **Try a swap** and **Review changes**.

> Just one small change. Can we replace the contact form with a complete booking system? Same budget, please.

- **Check the impact.** The preview pairs the original form with the proposed booking system. It prompts you to check availability, storage, reminders, cost and schedule. These implications are questions for review.
- **Merge the message.** The contact form stays on your checklist until you choose **Accept swap**. **Leave out** keeps the previous work. Review the acceptance criteria if you change a deliverable.
- **Open Risks.** Inspect the unchanged budget request, scheduling implications and source wording. Risk flags and readiness answer different questions.
- **Choose Draft reply.** Select **Decline unpaid work**, try a different tone and edit the draft. Copy it to your own conversation. BriefReady never sends a message.
- **Save the project.** Open **Projects**, enter a name and optional client, then select **Save to projects**. Search your saved work by name, client or project type.

## Try Scope Lock

A client agreed to a ₹25,000 website. Then a message arrives asking for a payment gateway, login and an admin dashboard. How much extra work does that add?

1. Open the [pre-filled example](https://shree-aru.github.io/briefready/?sample=scope-change) and choose **Review request**. If you have a saved review, it opens first. Use a private window to try the demo separately.
2. Click **Lock scope**. Read the client statements, check the box and choose **Lock version 1**.
3. Choose **Add reply → Try sample reply → Review changes → Merge reply**. Open **Scope v1** to compare, or go straight to **Quote separately**.
4. Try ₹500 per hour and enter 6, 8 and 12 hours. The estimate comes to **26 hours · ₹13,000 extra**. These are example inputs. Use your own hours and rate for real work.
5. Copy the estimate or select **Print / PDF**. Keep the three items outside your checklist until you agree on the change. Choose **Include** or **Leave out** for each item, then save a new version if the scope changed.

A lock records the exact statements you reviewed. It does not establish client approval. Open **Scope v1** and choose **Print v1 / PDF** for a clean copy of that version. Save your review file or opt into local storage to keep the history.

## Quick start

Open [the live app](https://shree-aru.github.io/briefready/), choose **Vague request**, then select **Review request**. To run it locally, use [Node.js 24](https://nodejs.org/) and npm.

```sh
git clone https://github.com/shree-aru/briefready.git
cd briefready
npm ci
npm run local
```

Open the address printed in the terminal. Press **Ctrl+C** to stop the development server.

## Try a real scoping decision

> Build a modern website quickly

| Finding | What the client said | What to do next |
| --- | --- | --- |
| Confirmed | “website” | Start the brief with the deliverable. |
| Unclear | “modern” and “quickly” | Ask for a design reference and a delivery date. |
| Missing | Pages, features, budget, content owner, approver and acceptance criteria | Choose which questions affect your estimate. |

Click a finding to highlight its source. Use **Capture a quote** if the rules missed something.

1. Open **Questions**. Deselect **Features** for this example and choose **Copy questions**. The app remembers the numbers on the last list you copied.
2. Select **Add client reply** and paste the example below. The client has answered out of order and added a request.
3. Select **Review changes**. Link the page list, content owner and design reference. Check the detected budget and deadline, then select **Merge reply**.

```text
3. ₹1,20,000
1. Home, About, Contact
2. 12 May 2027
4. Our marketing team
5. Apple product pages
Also add a booking form.
```

**Expected result** — Five answers update the draft. The booking form stays off the checklist until you choose **Include**. Ask whether it should email an enquiry or reserve a time slot before agreeing on the price.

## Working with a client

| Tool | How it helps |
| --- | --- |
| Scope changes | Match a direct replacement or removal against a previous task. Check the source, possible dependencies and price before accepting. Ambiguous instructions may require manual review. |
| Draft reply | Clarify work, quote additions, decline unpaid work, propose a new date or follow up. Drafts use local templates, selected context and any priced items. Check each draft before sending. |
| Project risks | Review potential pricing, schedule, revision, payment and approval issues. Each flag explains its reason and suggests a next step. Flags are heuristic and can miss details. |
| Project types | In Questions, review the detected profile or select Website, Brand design, Video, Mobile app, Social media or General. Click a suggested topic to include it in your numbered questions. |
| Recent projects | Save, rename, search, resume, remove and back up individual projects in one browser. Restore an entire backup as separate copies. |
| Readiness | See which key decisions have answers. Click the percentage to inspect the breakdown or adjust weights from 1× to 5×. Pending extras are separate. |
| Import | Drop in a document or screenshot. Check and correct extracted text before adding it as a request or reply. |
| Client link | Preview the chosen questions and optional confirmed statements. Clients can fill in answers, copy the response and send it back through your existing conversation. Paste the whole response into Add reply. |
| Scope Lock | Compare up to 12 dated snapshots of confirmed client statements. New tasks await a decision. Unresolved conflicts prevent a new lock. |
| Quote separately | Use your own rate in INR, USD, GBP, EUR, CAD or AUD. Blank hours omit a line. Each line rounds to the nearest minor currency unit. |
| Tone Switch | Choose Friendly, Formal or Brief, then edit individual questions and copy the list. |
| Reply Merge | Match numbered responses to the last copied questions. Inspect the proposed changes before merging. |
| Conflict Catcher | Compare conflicting statements, such as two delivery dates. Choose the applicable quote after the client clarifies. |
| Draft brief | Edit fields and track deliverables. Unresolved fields say **To be confirmed**. Your changes are labelled **Added by you**. |
| Client recap | Prepare a message with client statements, proposed additions and open questions. Internal edits and checklist notes stay private. |

Use **Copy brief** for an internal handoff in text or Markdown. Use **Client recap** for client communication. Review the message before sharing it. BriefReady never sends it for you.

## Privacy and limits

- Client links encode the preview in the URL fragment. Anyone with the link can read or change it. Keep sensitive details out of links. There is no automatic sync, recipient tracking or identity verification. A list identifier helps catch replies to a different set of questions.
- Imports accept TXT, Markdown, DOCX, text PDFs up to 30 pages, and PNG, JPEG or WebP screenshots up to 16 megapixels. The file limit is 12 MB. For a scanned PDF, import a screenshot of the relevant page. The English OCR reader loads on demand. Always verify names, dates, amounts and exclusions against the original file.
- When the browser reports an on-device language model is already available, **Check with on-device AI** offers an optional second pass. Each suggestion must match the request and is presented for manual review. The core workflow works without a model.

- The static app processes messages in the browser. It accepts one request and up to 11 replies, with a limit of 6,000 characters per message.
- Saving to **Projects** enables local autosave for that project. The list uses browser localStorage with a limit of 100 projects or available storage, whichever comes first. The previously remembered review migrates automatically. Open projects in one tab at a time. Back up all projects before clearing browser storage. There is no cloud sync.
- **Save review** downloads an individual JSON file. Restore it through **Privacy & storage → Open review file**. The v4 reader accepts v2 and v3 review files. **Projects → Restore backup** imports a multi-project file as new copies.
- Browser drafts and downloaded files are unencrypted and include original messages. Avoid shared devices and handle exports as client documents.
- An exact match proves the words appeared in the message. It cannot establish intent. Rules cover English and a limited set of Romanised Hindi phrases. They can miss unusual phrasing, conditions and exclusions. A 100% readiness score only means the tracked fields have answers. Check the source before committing to scope or price.

## How it works

The app stores each quoted finding with its source message and character position. It compares the quote against the exact slice of the original text. A mismatch fails verification. Missing decisions generate questions, and only confirmed deliverables automatically become tasks.

| Module | Responsibility |
| --- | --- |
| `app/page.tsx` | Next.js and React interface, highlighting, editing and storage |
| `app/review.ts` | TypeScript extraction rules, Zod validation, quote verification and conflict detection |
| `app/values.ts` | Date and budget comparison |
| `app/workflow.ts` | Numbered questions, reply matching, review files and client recaps |
| `app/changes.ts` | Match replacements and removals and explain potential impact |
| `app/insights.ts` | Profile-specific questions, risk signals and editable message generation |
| `app/projects.ts` | Local project storage, legacy migration, validation and backup recovery |
| `app/scope.ts` | Readiness, snapshots, comparisons and itemised estimates |
| `app/sharing.ts` | Client link validation, compact form data and numbered responses |
| `app/importer.ts` | PDF.js, fflate and Tesseract.js with locally served workers and English data |
| `app/local-ai.ts` | Optional browser model, schema checks and source filtering |
| `app/export.ts` | Brief and checklist exports |
| `pages/api/suggest.ts` | Optional server-side suggestions through Groq, disabled on GitHub Pages |

The interface uses Tailwind CSS, Lucide icons, Bricolage Grotesque and Inter. Status labels and icons accompany the highlight colours.

## Development

After the quick start, stop the development server and run the checks below. The final command serves the production build locally.

```sh
npm test
npm run build
npm run check
node scripts/check-export.mjs
node demo.mjs
```

The default build exports the static site to `out/`. Serve that folder at the root of a static host. The optional server mode requires a separate Node.js deployment. It transmits the selected request to Groq only when explicitly invoked. Keep API keys server-side. See the [server guide](docs/server.md) for configuration and safeguards.

### GitHub Pages

The [deployment workflow](.github/workflows/pages.yml) runs on pushes to `main` and manual dispatch. It runs the unit tests, applies the repository base path, builds the app, checks TypeScript and verifies local asset paths, then runs Playwright at desktop and phone widths before deploying `out/`. Choose **GitHub Actions** as the source in **Settings → Pages**. No Groq credentials are needed.

### Testing

Read the [v4 unit test report](docs/test-run.txt) or check [the latest GitHub Actions run](https://github.com/shree-aru/briefready/actions/workflows/pages.yml) for current results. Vitest covers synthetic requests, exact quotes, conflicts, scope history, cost calculations, sharing and mocked model responses. Playwright exercises the static build, including scope swaps, draft replies, project switching, industry questions, the client form, imports and screenshot OCR. Phone tests use a narrow Chrome viewport. These checks do not measure accuracy on real client projects.

For desktop and mobile browser tests, start `npm run local` and run the following in a second terminal.

```sh
npx playwright install chromium
npm run e2e -- --workers=1
```

## Project resources

- [Research notes](docs/research.md) contain background research and product comparisons.
- The build copies PDF.js, Tesseract.js, OCR data from `@tesseract.js-data/eng`, and associated notices to `public/reader/`. DOCX extraction uses fflate.
- `docs/` includes notices for the fonts, icons and Next.js.

Developed by **CypherSquad** with OpenAI Codex assistance.
