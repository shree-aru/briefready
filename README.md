# BriefReady

[![Open live demo on GitHub Pages](docs/live-demo.svg)](https://shree-aru.github.io/briefready/)

**GitHub Pages** · [https://shree-aru.github.io/briefready/](https://shree-aru.github.io/briefready/)

[Try the example](#try-a-real-scoping-decision) · [Development](#development) · [Privacy](#privacy-and-limits)

**If they didn’t say it, we won’t assume it.**

BriefReady helps freelancers and small teams turn client messages into an editable project brief before quoting a price. Check what the client actually asked for, send focused follow-up questions and review new work before it reaches your checklist.

Built by **CypherSquad**. The GitHub Pages app runs in your browser without an account, database or API key.

![BriefReady highlights the client's original words beside one confirmed deliverable, two unclear phrases and six missing decisions.](docs/review.jpeg)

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
| Tone Switch | Choose Friendly, Formal or Brief, then edit individual questions and copy the list. |
| Reply Merge | Match numbered responses to the last copied questions. Inspect the proposed changes before merging. |
| Conflict Catcher | Compare conflicting statements, such as two delivery dates. Choose the applicable quote after the client clarifies. |
| Draft brief | Edit fields and track deliverables. Unresolved fields say **To be confirmed**. Your changes are labelled **Added by you**. |
| Client recap | Prepare a message with client statements, proposed additions and open questions. Internal edits and checklist notes stay private. |

Use **Copy brief** for an internal handoff in text or Markdown. Use **Client recap** for client communication. Review the message before sharing it. BriefReady never sends it for you.

## Privacy and limits

- The static app processes messages in the browser. It accepts one request and up to 11 replies, with a limit of 6,000 characters per message.
- The shield menu lets you remember one review on the current device. **Save review** downloads a JSON file for a separate project. Restore it through **Privacy & storage → Open review file**.
- Browser drafts and downloaded files are unencrypted and include original messages. Avoid shared devices and handle exports as client documents.
- An exact match proves the words appeared in the message. It cannot establish intent. The English rules can miss unusual phrasing, conditions and exclusions. Check the source before committing to scope or price.

## How it works

The app stores each quoted finding with its source message and character position. It compares the quote against the exact slice of the original text. A mismatch fails verification. Missing decisions generate questions, and only confirmed deliverables automatically become tasks.

| Module | Responsibility |
| --- | --- |
| `app/page.tsx` | Next.js and React interface, highlighting, editing and storage |
| `app/review.ts` | TypeScript extraction rules, Zod validation, quote verification and conflict detection |
| `app/values.ts` | Date and budget comparison |
| `app/workflow.ts` | Numbered questions, reply matching, review files and client recaps |
| `app/export.ts` | Brief and checklist exports |
| `pages/api/suggest.ts` | Optional server-side suggestions through Groq, disabled on GitHub Pages |

The interface uses Tailwind CSS, Lucide icons, Bricolage Grotesque and Inter. Status labels and icons accompany the highlight colours.

## Development

After the quick start, stop the development server and run the checks below. The final command serves the production build locally.

```sh
npm test
npm run build
npm run check
node demo.mjs
```

The default build exports the static site to `out/`. Serve that folder at the root of a static host. The optional server mode requires a separate Node.js deployment. It transmits the selected request to Groq only when explicitly invoked. Keep API keys server-side. See the [server guide](docs/server.md) for configuration and safeguards.

### GitHub Pages

The [deployment workflow](.github/workflows/pages.yml) runs on pushes to `main` and manual dispatch. It runs the unit tests, applies the repository base path, builds the app, checks TypeScript and verifies local asset paths before deploying `out/`. Choose **GitHub Actions** as the source in **Settings → Pages**. No Groq credentials are needed.

### Testing

The release includes **68 passing Vitest checks** covering synthetic requests, exact quotes, conflicts, reply matching, exports and mocked provider responses. See the [test log](docs/test-run.txt) for the recorded run. These checks do not measure accuracy on real client projects.

For desktop and mobile browser tests, start `npm run local` and run the following in a second terminal.

```sh
npx playwright install chromium
npm run e2e
```

## Project resources

- [Research notes](docs/research.md) contain background research and product comparisons.
- `docs/` includes notices for the fonts, icons and Next.js.

Developed by **CypherSquad** with OpenAI Codex assistance.
