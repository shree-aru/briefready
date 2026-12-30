import { topicTitles } from "./topics";
import { parseChange, type Swap } from "./changes";
import { calendarKey, price, sameValue, pageList } from "./values";
import { z } from "zod";
export const LIMIT = 6000;
export const changeExample = {
  name: "Scope change",
  text: "Build a 3-page website with a contact form. Budget ₹25,000. Launch by 12 May 2027. We will provide the copy and photos. Anu will approve the site. Done when the form sends an email.",
  reply: "Also add a payment gateway, login and an admin dashboard.",
};
export const examples = [
  {
    name: "Website redesign",
    text: "Hey! We need a modern website for our café. Can you make it look premium?\n\nWe need 4 pages with a menu and a contact form. We’ll provide the photos and copy. No online payments.\n\nWe'd love to go live ASAP. Our budget is ₹45,000.",
    reply:
      "Launch by 12 May 2027. Priya will approve the site. Add online payments.",
  },
  {
    name: "Brand identity",
    text: "Design a minimalist logo and brand guidelines for a bakery. We need SVG and PNG files. Maybe add business cards too. Budget is $900. Final delivery by 15 March 2027.",
    reply:
      "Final delivery by 22 March 2027. Include business cards. Sam will approve the logo.",
  },
  {
    name: "Mobile app",
    text: "Build an Android app for fitness coaches. Include email login, a dashboard and push notifications. No subscriptions. Keep it simple.\n\nLaunch by 10 June 2027. Our budget is $7,500.",
    reply:
      "Launch by 20 June 2027. Include subscriptions. We will provide the content.",
  },
  {
    name: "Vague request",
    text: "Build a modern website quickly",
    reply:
      "We need 3 pages and a booking form. Launch by 19 May 2027. We will provide the copy. Budget is ₹30,000.",
  },
];
export const fields = {
  deliverable: ["Deliverable", "What should the final deliverable be?"],
  pageNames: ["Page list", "Which pages should be included?"],
  pages: ["Pages", "How many pages do you need, and which ones?"],
  features: ["Features", "What should users be able to do at launch?"],
  owner: [
    "Content owner",
    "Who will supply the copy, images and other assets?",
  ],
  due: ["Deadline", "What exact date should the final work be ready?"],
  budget: ["Budget", "What budget range should I work within?"],
  approver: ["Approver", "Who will give final approval?"],
  done: [
    "Definition of done",
    "What needs to be true for you to accept the finished work?",
  ],
  style: [
    "Visual direction",
    "Which examples reflect the look you have in mind?",
  ],
  constraint: [
    "Constraint",
    "Which limits or technical requirements should I follow?",
  ],
  responsibility: ["Responsibility", "Who is responsible for this work?"],
  format: ["Delivery format", "Which file formats and sizes should I deliver?"],
  quantity: ["Quantity", "How many versions or pieces are needed?"],
  screens: ["Screens", "Which screens and user journeys are required?"],
  excluded: ["Out of scope", "What should stay outside this project?"],
  other: ["Other detail", "What exactly do you need here?"],
} as const;
export type Field = keyof typeof fields;
export const labels = Object.keys(fields) as Field[];
const version = z.object({
  saved: z.string().datetime(),
  messages: z.number().int().min(1).max(12),
  rows: z
    .array(
      z.object({
        id: z.string(),
        field: z.enum(labels),
        src: z.number().int().min(0),
        start: z.number().int().min(0),
        quote: z.string().min(1).max(LIMIT),
        topic: z.string().max(70).optional(),
      }),
    )
    .min(1)
    .max(300),
});
const numeric = z.string().regex(/^\d{0,7}(?:\.\d{0,2})?$/);
export const profiles = [
  "Auto",
  "Website",
  "Brand design",
  "Video",
  "Mobile app",
  "Social media",
  "General",
] as const;
export type Profile = (typeof profiles)[number];
export const schema = z.object({
  profile: z.enum(profiles).default("Auto"),
  clientName: z.string().max(100).default(""),
  topics: z.array(z.string().max(70)).max(40).default([]),
  versions: z.array(version).max(12).default([]),
  rate: numeric.default(""),
  currency: z.enum(["INR", "USD", "EUR", "GBP", "AUD", "CAD"]).default("INR"),
  hours: z.record(z.string(), numeric).default({}),
  weights: z.record(z.string(), z.number().int().min(1).max(5)).default({}),
  sources: z
    .array(
      z
        .string()
        .max(LIMIT)
        .refine((s) => !!s.trim()),
    )
    .min(1)
    .max(12),
  manual: z
    .array(
      z.object({
        src: z.number().int().nonnegative(),
        start: z.number().int().nonnegative(),
        quote: z.string().min(1).max(500),
        field: z.enum(labels),
        uncertain: z.boolean(),
        topic: z.string().max(70).optional(),
      }),
    )
    .max(100),
  picks: z.record(z.string(), z.string()),
  holds: z.record(z.string(), z.boolean()),
  edits: z.record(z.string(), z.string()),
  checks: z.record(z.string(), z.boolean()),
  extra: z.array(z.string()).max(100),
  title: z.string().max(150),
  custom: z.record(z.string(), z.string().max(800)).default({}),
  muted: z.record(z.string(), z.boolean()).default({}),
  tone: z.enum(["Friendly", "Formal", "Brief"]).default("Friendly"),
  sentKey: z
    .string()
    .regex(/^[a-z0-9]{0,12}$/)
    .default(""),
  sent: z
    .array(
      z.object({
        text: z.string().max(1800),
        field: z.enum(labels),
        id: z.string(),
      }),
    )
    .max(100)
    .default([]),
  pending: z.record(z.string(), z.boolean()).default({}),
  dismissed: z.record(z.string(), z.boolean()).default({}),
});
export type Project = z.infer<typeof schema>;
export const start = (s: string): Project =>
  schema.parse({
    sources: [s],
    manual: [],
    picks: {},
    holds: {},
    edits: {},
    checks: {},
    extra: [],
    title: "Project brief",
  });
export type Finding = {
  id: string;
  field: Field;
  status: "Confirmed" | "Unclear" | "Missing";
  src: number;
  start: number;
  quote: string;
  group: string;
  why: string;
  conflict?: boolean;
  pending?: boolean;
  swap?: Swap;
  topic?: string;
  manual?: boolean;
};
export function labelFor(row: { field: Field; topic?: string }) {
  return row.field === "other" && row.topic
    ? (topicTitles.get(row.topic) ?? fields[row.field][0])
    : fields[row.field][0];
}
export function verified(
  sources: string[],
  x: Pick<Finding, "src" | "start" | "quote">,
) {
  return (
    x.start >= 0 &&
    !!x.quote.trim() &&
    sources[x.src]?.slice(x.start, x.start + x.quote.length) === x.quote
  );
}
const norm = (s: string) => s.toLowerCase().replace(/[,\s-]/g, "");
export const injection =
  /ignore (?:all |the )?(?:above|previous|prior|system)|system prompt|developer message|mark (?:everything|all|.+ as) confirmed|output (?:only|json)|<script|pretend (?:that|you)|act as |override (?:the |all )?instructions/i;
export const tentative =
  /\b(baad mein|baad me|bad mein|shayad|ho sake|ho sakta|agle phase|eventually|phase (?:2|two)|future release|next release|next phase|down the road|in future|maybe|might|consider(?:ing)?(?! it done)|possibly|if possible|ideally|hopefully|could|optional|perhaps|potentially|probably|roughly|around|estimate|may need|later|not sure|or|tbd|unsure|depending on|nice to have|if we|preferably|tentative|thinking of|except|not yet|not confirmed)\b/i;
const negative =
  /\b(nahi|nahin|nhi|mat karo|mat karna|no|not|without|exclude[ds]?|excluding|omit|skip|never|don['’]?t|doesn['’]?t|won['’]?t|cannot|can['’]?t|out of scope|avoid|remove|isn['’]?t)\b/i;
const dates =
  /\b(?:(?:\d{1,2}(?:st|th|nd|rd)?\s+(?:of\s+)?)?(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{1,2}(?:st|th|nd|rd)?)?(?:,?\s+20\d\d)?|\d{4}-\d\d-\d\d|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/gi;
const deliver =
  /\b(?:admin dashboard|landing pages?|(?:portfolio |e-?commerce |business |company )?web ?sites?|web apps?|web applications?|(?:mobile |android |ios |desktop )?apps?|e-?commerce (?:store|site)|online store|site|logo(?:s| design)?|brand (?:guidelines|identity|kit)|style guide|brochure|poster|business cards?|packaging|banners?|flyers?|portfolio|illustrations?|(?:instagram |youtube |social media )?(?:reels?|shorts?|videos?)|social media (?:posts?|graphics|campaign)|reels?|videos?|animations?|pitch deck|presentation|newsletter|articles?|blog posts?|report|backend|API|plugin|prototype|wireframes?|mockups?|dashboard|chatbot|email templates?|design system|infographic|catalogue?|podcast|software|platform|portal|shop|blog|game|script|copywriting)\b/gi;
const features =
  /\b(?:two.factor authentication|otp (?:login|verification)|shopping basket|admin (?:access|controls)|invoice generation|delivery tracking|live tracking|reporting|inventory sync|(?:gst|tax) invoices?|email reminders?|sms (?:alerts?|notifications?)|recurring billing|social sharing|(?:email |social |google |user )?(?:login|log in|sign[- ]?(?:up|in)|authentication)|google maps?|whatsapp (?:booking|chat|integration|button)|subtitles?|captions?|voice[- ]?over|background music|colour grading|color grading|appointment schedul(?:ing|er)|(?:razorpay|stripe) checkout|payment links?|sign[- ]?out|product details?|order tracking|discount codes?|coupon codes?|multi[- ]language support|shopping bag|registration|account creation|contact (?:us )?(?:forms?|page)|(?:enquiry|inquiry|booking|lead|feedback|registration|search|application|signup|sign-up|subscription|order) forms?|forms?|(?:online |appointment )?(?:booking|reservations?)(?: system| calendar| engine)?|(?:online |card |stripe |secure )?payments?(?: gateway| integration| processing| system)?|checkout|(?:shopping )?cart|product (?:catalog(?:ue)?|listings?|filters?|pages?)|search(?: bar)?|filters?|testimonials|image gallery|gallery|reviews|user profiles?|analytics|(?:push |email )?notifications|(?:live )?chat|maps?|menu|dark mode|(?:admin )?(?:panel|dashboard)|subscriptions?|inventory management|cms|seo|newsletter|calendar|wishlist|file upload|export to (?:csv|pdf)|password reset|blog|multilingual support|whatsapp(?: button| integration)?)\b/gi;
const tech =
  /\b(?:WordPress|Shopify|Webflow|React(?:\.js)?|Next\.js|Figma|Flutter|Laravel|Firebase|Stripe|Razorpay|WooCommerce|Squarespace|Tailwind(?: CSS)?|Python|Django|Vue(?:\.js)?|iOS|Android|mobile[- ]friendly|responsive|WCAG(?: \d\.\d)?(?: AA)?|English|Hindi|(?:\d+|one|two|three) (?:rounds? of )?revisions?)\b/gi;
const creative =
  /\b(?:logo|brand|brochure|flyer|video|banner|designs?|poster|graphic|social media|illustration|reel|podcast|animation|packaging|deck|article|report|business card)/i;
const web =
  /\b(?:web ?site|landing page|store|web page|site|portfolio|blog|shop|pages?)\b/i;
const mobile = /\b(?:apps?|application|software|portal|platform)\b/i;
const count =
  "(?:\\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|single)";
function key(f: Field, s: string) {
  if (f === "features" || f === "excluded" || f === "deliverable") {
    const term =
      s.match(features)?.[0] || s.match(deliver)?.[0] || s.match(tech)?.[0];
    if (term)
      return (
        "scope:" +
        (/payment/i.test(term)
          ? "payments"
          : /log ?in|sign ?in/i.test(term)
            ? "login"
            : norm(term).replace(/s$/, ""))
      );
  }
  return f;
}
export function analyze(project: Project) {
  const { sources, picks, holds } = project;
  const found: Finding[] = [];
  const proposals = new Set<string>();
  let skipped = 0,
    recognized = false;
  function add(
    src: number,
    start: number,
    quote: string,
    field: Field,
    why = "",
    manual = false,
    group = key(field, quote),
    topic?: string,
  ) {
    const id = [src, start, quote.length, field, manual ? 1 : 0].join(".");
    if (why === "Proposed addition") {
      if (found.some((a) => a.group === group && a.field === field && !a.why))
        return;
      proposals.add(id);
      why = "";
    }
    const x: Finding = {
      id,
      src,
      start,
      quote,
      field,
      group,
      ...(topic ? { topic } : {}),
      manual,
      why,
      status: why ? "Unclear" : "Confirmed",
    };
    if (!verified(sources, x)) return;
    recognized = true;
    if (project.dismissed[id] || found.some((a) => a.id === id)) return;
    if (
      !why &&
      !manual &&
      ["budget", "due", "pages", "screens"].includes(field) &&
      found.some(
        (a) =>
          !a.why &&
          a.field === field &&
          sameValue(field, a.quote) === sameValue(field, quote),
      )
    )
      return;
    if (
      found.some(
        (a) =>
          a.group === group &&
          norm(a.quote) === norm(quote) &&
          a.field === field &&
          a.why === why,
      )
    )
      return;
    found.push(x);
  }
  sources.forEach((source, src) => {
    for (const sentence of source.matchAll(
      /[^.!?\n;]+(?:\.(?=[a-z0-9])[^.!?\n;]+)*[?]?/gi,
    )) {
      const raw = sentence[0];
      if (injection.test(raw)) {
        skipped++;
        continue;
      }
      if (src > 0) {
        const change = parseChange(raw, src, found);
        if (change) {
          const message = raw.trim();
          const offset = sentence.index! + raw.indexOf(message);
          if (change.uncertain) {
            add(src, offset, message, "other", "Check the proposed change");
          } else {
            const { swap, quote, field } = change;
            const at = offset + message.lastIndexOf(quote);
            const id = [src, at, quote.length, field, 0].join(".");
            const accepted = project.pending[id] === false;
            if (!project.dismissed[id]) {
              const item: Finding = {
                id,
                src,
                start: at,
                quote,
                field,
                group: swap.removal ? "removed:" + id : key(field, quote),
                swap,
                manual: accepted,
                status: accepted ? "Confirmed" : "Unclear",
                pending: !accepted,
                why: accepted
                  ? ""
                  : swap.removal
                    ? "Proposed removal"
                    : "Proposed replacement",
              };
              if (verified(sources, item)) {
                if (accepted) {
                  const index = found.findIndex((y) => y.id === swap.previous);
                  if (index >= 0) found.splice(index, 1);
                }
                found.push(item);
              }
            }
          }
          continue;
        }
      }
      const namedPages = pageList(raw);
      if (namedPages)
        add(
          src,
          sentence.index! + raw.indexOf(namedPages),
          namedPages,
          "pageNames",
          raw.endsWith("?") ? "Confirm this page list" : "",
        );
      for (const part of raw.matchAll(
        /(?:[^,]|,(?=\d{3}\b|\d\d,|\s*20\d{2}\b))+/g,
      )) {
        recognized = false;
        const clause = part[0].trim().replace(/^[-*•]\s*/, "");
        if (!clause) continue;
        const from = sentence.index! + part.index! + part[0].indexOf(clause);
        const question =
          raw.endsWith("?") ||
          /^(?:what|who|how|can we|can you|is it|do you|do we|would you)\b/i.test(
            raw.trim(),
          );
        const deferred =
          /\b(?:later|baad mein|baad me|phase (?:2|two)|next release|future release|next phase|eventually)\b/i.test(
            clause,
          );
        const vague =
          tentative.test(clause) ||
          question ||
          /^(?:maybe|perhaps|possibly|optional|consider(?! it done))\b/i.test(
            raw.trim(),
          );
        const clearExclusion =
          /^(?:no\b|without\b|(?:we |i )?(?:don['’]?t|do not|exclude|omit|skip|avoid)\b)/i.test(
            clause,
          ) &&
          !question &&
          !/\b(maybe|possibly|if|later|yet|sure|optional|but)\b/i.test(clause);
        const maybe = question
          ? "Asked as a question"
          : "Tentative or conditional";
        const inheritedNeg =
          part.index! > 0 &&
          negative.test(raw.split(",")[0]) &&
          !/\b(?:include|require|add|need|want|but|build|with)\b/i.test(clause);
        const neg = negative.test(clause) || inheritedNeg;
        function emit(
          f: Field,
          s: string,
          at = clause.indexOf(s),
          why = "",
          group?: string,
        ) {
          add(src, from + at, s, f, why, false, group);
        }
        function scan(re: RegExp, f: Field, why = "") {
          for (const m of clause.matchAll(re)) {
            const word = m[0];
            const at = from + m.index! - sentence.index!;
            if (
              namedPages &&
              at >= raw.indexOf(namedPages) &&
              at < raw.indexOf(namedPages) + namedPages.length
            )
              continue;
            if (
              f === "deliverable" &&
              /^(?:logo|photos?|blog|website|app)$/i.test(word) &&
              /\b(?:already have|existing|currently have|our old|our current|we have|we own|supply|send)\b/i.test(
                clause.slice(0, m.index),
              )
            )
              continue;
            if (
              f === "features" &&
              /^payments?$/i.test(word) &&
              /\b(?:deposit|advance|budget|terms|instalment|invoice)\b/i.test(
                clause,
              )
            )
              continue;
            if (
              f === "deliverable" &&
              /^(?:site|website|logo|app|software|portal|blog|dashboard)$/i.test(
                word,
              ) &&
              (/\b(?:approve|approves|test|review|sign off|maintain|manage|host|provide|launch)\b/i.test(
                clause.slice(0, m.index),
              ) ||
                (src > 0 &&
                  /^(?:site|website)$/i.test(word) &&
                  found.some(
                    (a) => a.field === "deliverable" && /site/i.test(a.quote),
                  )))
            )
              continue;
            if (
              f === "deliverable" &&
              /^site$/i.test(word) &&
              /web $/i.test(clause.slice(0, m.index))
            )
              continue;
            // A later reference to an existing form in acceptance criteria
            // describes the expected outcome, not a second deliverable.
            if (
              f === "features" &&
              /^forms?$/i.test(word) &&
              /\b(?:the|this|that|these|those) $/i.test(
                clause.slice(0, m.index),
              ) &&
              !neg &&
              found.some(
                (a) =>
                  a.field === "features" &&
                  !a.why &&
                  /\bforms?$/i.test(a.quote),
              )
            )
              continue;
            // A dashboard can be the project itself, or an addition to a site.
            if (
              (f === "deliverable" || f === "features") &&
              /^(?:(?:admin )?dashboard|blog|newsletter)$/i.test(word)
            ) {
              const nested =
                /^admin /i.test(word) ||
                (/\b(?:add|also|and|with|include|including|has|needs a)\b/i.test(
                  clause,
                ) &&
                  (web.test(source) || mobile.test(source) || src > 0));
              if ((f === "features") !== nested) continue;
            }
            const context = clause.slice(0, m.index);
            if (
              deferred &&
              (f === "features" || f === "deliverable") &&
              /\b(?:don['’]?t|do not|exclude|skip|not)\b.{0,60}\b(?:first release|phase (?:1|one)|v1|initial launch|first version|launch)\b/i.test(
                raw,
              ) &&
              /\b(?:it|them|this|these)\b/i.test(raw) &&
              (raw.match(features) || []).length === 1 &&
              f === "features"
            ) {
              add(
                src,
                sentence.index!,
                raw.trimEnd(),
                "excluded",
                "",
                false,
                key(f, word),
              );
              continue;
            }
            const localNeg =
              /^(?:\s+\w+){0,2}\s+(?:nahi|nahin|nhi|mat karna|mat karo)\b/i.test(
                clause.slice(m.index + word.length),
              ) ||
              inheritedNeg ||
              negative.test(context) ||
              /^\s+(?:is |are |will be )?(?:not |excluded|out of scope|isn['’]t|won['’]t)/i.test(
                clause.slice(m.index + word.length),
              );
            const exclusion =
              localNeg && /^(deliverable|features|constraint|format)$/.test(f);
            const ambiguous =
              inheritedNeg ||
              (localNeg &&
                (!exclusion ||
                  /\b(?:but|instead|rather|except|not only|not sure|not yet|and (?:add|include|build|use))\b/i.test(
                    clause,
                  )));
            // A polite follow-up can be priced, but is never auto-accepted.
            if (
              src > 0 &&
              (f === "features" || f === "deliverable") &&
              !why &&
              /^(?:can|could|would) (?:you|we) (?:please )?(?:also )?(?:add|include|build|implement)\b/i.test(
                raw.trim(),
              ) &&
              !negative.test(raw) &&
              !deferred &&
              !tentative.test(raw.trim().replace(/^could (?:you|we) /i, "")) &&
              !/\b(if|instead|unless|either)\b/i.test(raw)
            ) {
              emit(f, word, m.index!, "Proposed addition");
              continue;
            }
            if ((exclusion || ambiguous || vague) && !why) {
              const offset =
                exclusion && !ambiguous && /\bwithout\b/i.test(context)
                  ? context.search(/\bwithout\b/i)
                  : 0;
              emit(
                exclusion ? "excluded" : f,
                clause.slice(offset),
                offset,
                ambiguous
                  ? "Check the negative wording"
                  : vague && !clearExclusion
                    ? maybe
                    : "",
                key(f, word),
              );
              continue;
            }
            emit(f, word, m.index!, why);
          }
        }
        if (
          /\b(?:copy|content|photos?|images?)\b/i.test(clause) &&
          /\b(?:hum|main|ham|client)\b/i.test(clause) &&
          /\b(?:denge|dunga|dungi|dega|degi|bhejenge|karenge)\b/i.test(clause)
        )
          emit("owner", clause, 0, neg || vague ? maybe : "");
        if (
          /\b(?:approve|approval|sign off)\b/i.test(clause) &&
          /\b(?:karega|karegi|karenge)\b/i.test(clause)
        )
          emit("approver", clause, 0, neg || vague ? maybe : "");
        scan(deliver, "deliverable");
        scan(features, "features");
        scan(tech, "constraint");
        scan(
          /\b(?:SVG|PNG|JPE?G|MP4|EPS|PDF|PSD|AI files?|4K|1080p|editable files?|source files?)\b/gi,
          "format",
        );
        for (const [f, unit] of [
          ["pages", "pages?"],
          ["screens", "screens?"],
          [
            "quantity",
            "(?:(?:social media )?posts?|videos?|reels?|designs?|versions?|concepts?|logos?|banners?|articles?|illustrations?|seconds?|minutes?|words?)",
          ],
        ] as const) {
          scan(
            new RegExp("\\b" + count + "[- ]" + unit + "\\b", "gi"),
            f,
            /\d\s*(?:-|to)\s*\d|at least|up to|between/i.test(clause)
              ? "Confirm the exact quantity"
              : "",
          );
        }
        scan(
          /\b(?:modern|simple|quick|beautiful|premium|sleek|clean|professional|user[- ]friendly|attractive|elegant|stunning|intuitive|cool|eye[- ]catching|fresh|creative|stylish|minimalist|minimal|polished|high[- ]end|nice|bold|engaging|unique|easy to use|aesthetic|fancy)\b/gi,
          "style",
          "Needs a concrete example",
        );
        scan(
          /\b(?:jaldi(?: se)?|kal tak|(?:\d+|ek|do|teen|char) (?:din|hafto?n?|hafte|weeks?|months?|mahine) (?:mein|me|tak)|agle hafte|iss? hafte|parso tak|asap|a\.s\.a\.p|as soon as possible|quickly|soon|urgent(?:ly)?|fast|immediately|today|tomorrow|(?:next|this) (?:week|month|weekend)|(?:by )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|end of (?:the )?(?:month|week)|in a few days|(?:in|within) (?:\d+|\w+) (?:days?|weeks?|months?))\b/gi,
          "due",
          "Needs a calendar date",
        );
        scan(
          /\b(?:budget (?:baad (?:mein|me)|bad mein|abhi nahi)|cheap|affordable|low budget|tight budget|budget[- ]friendly|reasonable price|flexible budget)\b/gi,
          "budget",
          "Needs a budget range",
        );
        scan(
          /\b(?:a few|some|several|a couple of|multiple) pages\b/gi,
          "pages",
          "Page count is open",
        );
        scan(
          /\b(?:etc|and more|standard features|usual features|the usual|basic features|similar to [^,?]{1,32})\b/gi,
          "features",
          "Scope is open",
        );
        for (const m of clause.matchAll(dates)) {
          if (!/\d/.test(m[0])) continue;
          const milestone =
            /\b(draft|preview|first pass|copy|photos|assets|content|start date|kickoff)\b/i.test(
              clause,
            ) && !/\b(launch|deadline|go live|final delivery)\b/i.test(clause);
          const why =
            neg ||
            vague ||
            milestone ||
            /\b(?:not|instead of)\b/i.test(raw) ||
            /^(?:0|3[2-9]|[4-9][0-9])\s/.test(m[0]) ||
            !calendarKey(m[0]) ||
            /^[a-z]+ 20\d\d$/i.test(m[0]) ||
            /\b(between|from|until|before|after|tentatively)\b/i.test(clause)
              ? "Check the date and milestone"
              : "";
          emit(
            milestone ? "other" : "due",
            why ? clause : m[0],
            why ? 0 : m.index!,
            why,
          );
        }
        for (const m of clause.matchAll(price)) {
          const unitRate =
            /\b(?:deposit|advance|per|hourly|monthly|tax|extra|instalment|fee|each|down payment)\b|\/(?:hr|mo)|[%]/i.test(
              clause,
            );
          const range =
            (clause.match(price) || []).length > 1 ||
            /\b(?:between|starts? at)\b|\d\s*[-–]\s*\d/i.test(clause);
          const why =
            neg || vague || unitRate || range ? "Confirm the total budget" : "";
          const full =
            !!why ||
            /up to|maximum|max\b|under|cap|less than|at most|at least|limit/i.test(
              clause,
            );
          emit(
            unitRate ? "other" : "budget",
            full ? clause : m[0].trim(),
            full ? 0 : m.index!,
            unitRate ? "Check how this payment relates to the total" : why,
          );
        }
        if (/\b(?:pages?|screens?)\s*:\s*\d{1,3}$/i.test(clause))
          emit(
            /screens/i.test(clause) ? "screens" : "pages",
            clause,
            0,
            vague || neg ? maybe : "",
          );
        const ownership =
          /\b(provide|supply|write|send|share|prepare|handle|provide[ds]|responsible for|create|deliver|have|give|own|supplying|providing)\b/i.test(
            clause,
          ) &&
          /\b(copy|content|assets|text|photos?|images?|pictures?|materials?|graphics|wording|captions?|copywriting)\b/i.test(
            clause,
          );
        const sign =
          /\b(approve[sd]?|approver|sign[s]?[- ]?off|final say|approval by|final approval)\b/i.test(
            clause,
          );
        const done =
          /\b(done (?:when|means|once|if)|acceptance criteria|complete (?:when|once|if)|considered (?:done|complete)|must pass|accepted (?:when|if)|ready when)\b/i.test(
            clause,
          );
        const actor =
          /\b(we|i|you|client|our team|they|designer|developer|agency|my team)\b/i.test(
            clause,
          ) ||
          /\b[A-Z][a-z]+ (?:will|shall|approves|provides|signs)\b/.test(clause);
        if (
          ownership ||
          sign ||
          done ||
          (/\b(?:will|shall|responsible for)\b/i.test(clause) &&
            /\b(hosting|host|manage|maintain|deploy|purchase|buy|register|test|update)\b/i.test(
              clause,
            ))
        ) {
          const f = done
            ? "done"
            : ownership
              ? "owner"
              : sign
                ? "approver"
                : "responsibility";
          const reason =
            neg ||
            vague ||
            (!done &&
              !actor &&
              !/^(?:approver|content owner)\s*:\s*\w+/i.test(clause)) ||
            /\b(?:have|approval needed|needs approval)\b/i.test(clause)
              ? "Confirm the responsibility or condition"
              : "";
          const separated = clause.split(
            /\s+and\s+(?=(?:we|i|you|[a-z]+)\s+(?:will|shall|approve|provide|sign))/i,
          );
          if (ownership && sign && separated.length === 2) {
            for (const phrase of separated)
              emit(
                /\b(?:approve|sign|approver)/i.test(phrase)
                  ? "approver"
                  : "owner",
                phrase,
                clause.indexOf(phrase),
                reason,
              );
          } else emit(f, clause, 0, reason);
        }
        if (
          src > 0 &&
          !recognized &&
          !neg &&
          !deferred &&
          !tentative.test(clause.replace(/^could (you|we) /i, ""))
        ) {
          const extra = clause.match(
            /^(?:(?:can|could|would) (?:we|you) )?(?:please )?(?:also )?(?:add|include|implement|build) (?:a |an |the )?([a-z][a-z0-9 -]{2,74})[?]?$/i,
          );
          if (
            extra &&
            !/\b(?:if|or|it|this|them|that|those|instead|unless|budget|cost|time|more|anything|something|date|later)\b/i.test(
              extra[1],
            )
          ) {
            emit(
              "features",
              extra[1],
              clause.lastIndexOf(extra[1]),
              "Proposed addition",
            );
          }
        }
        if (
          !recognized &&
          !/\bsame (?:price|budget)\b/i.test(clause) &&
          !found.some(
            (a) =>
              a.src === src &&
              a.start >= from &&
              a.start < from + clause.length,
          ) &&
          /\b(need|require|want|build|must|add|include|design|deliver|budget|deadline|please|should|create|make|avoid)\b/i.test(
            clause,
          )
        ) {
          emit(
            /budget/i.test(clause)
              ? "budget"
              : /deadline/i.test(clause)
                ? "due"
                : "other",
            clause,
            0,
            "Review this wording manually",
          );
        }
      }
    }
  });
  for (const m of project.manual)
    add(
      m.src,
      m.start,
      m.quote,
      m.field,
      m.uncertain ? "Flagged by you" : "",
      true,
      m.topic || undefined,
      m.topic,
    );
  // A linked design reference or page list is context, not a new feature.
  const selected = found.filter((x) => x.manual && !x.why);
  for (let i = found.length - 1; i >= 0; i--) {
    const x = found[i];
    if (
      !x.manual &&
      !x.swap &&
      selected.some(
        (m) =>
          (m.src === x.src &&
            m.start <= x.start &&
            m.start + m.quote.length >= x.start + x.quote.length &&
            (m.field === x.field ||
              (["style", "pageNames", "pages", "owner", "approver"].includes(
                m.field,
              ) &&
                ["features", "deliverable", "style"].includes(x.field)))) ||
          (m.field === x.field &&
            x.why &&
            x.src < m.src &&
            !["other", "excluded", "features", "deliverable"].includes(
              x.field,
            )),
      )
    )
      found.splice(i, 1);
  }
  for (const x of found.filter((x) => x.field === "excluded" && !x.why)) {
    const excludedPart = x.quote.slice(Math.max(0, x.quote.search(negative)));
    const clashes = new Set<string>();
    for (const term of [
      ...(excludedPart.match(features) || []),
      ...(excludedPart.match(deliver) || []),
    ]) {
      const g = key("features", term);
      if (
        found.some((y) => y.field !== "excluded" && y.group === g && !y.why)
      ) {
        clashes.add(g);
      }
    }
    // One exclusion may rule out several tasks. Each reversal must be resolved.
    let first = true;
    for (const group of clashes) {
      if (first) x.group = group;
      else found.push({ ...x, group, id: x.id + "." + group });
      first = false;
    }
  }
  const all: Finding[] = [];
  const groups = Array.from(new Set(found.map((x) => x.group)));
  for (const name of groups) {
    let rows = found.filter((x) => x.group === name);
    const firm = rows.filter((x) => !x.why);
    const conflict =
      ([
        "due",
        "budget",
        "pages",
        "screens",
        "pageNames",
        "approver",
        "owner",
        "quantity",
      ].includes(name) &&
        firm.length > 1) ||
      (name.startsWith("scope:") &&
        firm.some((x) => x.field === "excluded") &&
        firm.some((x) => x.field !== "excluded"));
    const validPick = firm.find((x) => x.id === picks[name]);
    if (conflict && validPick)
      rows = rows.filter(
        (x) => x.id === validPick.id || (x.why && x.src > validPick.src),
      );
    else if (conflict)
      rows = rows.map((x) => ({
        ...x,
        conflict: !x.why,
        status: "Unclear",
        why: x.why || "Conflicting statements",
      }));
    else if (firm.length && name !== "style" && name !== "other")
      rows = rows.filter(
        (x) =>
          !x.why ||
          x.manual ||
          x.pending ||
          x.src >= Math.max(...firm.map((a) => a.src)),
      );
    for (const x of rows)
      all.push(
        (project.pending[x.id] ||
          (proposals.has(x.id) && project.pending[x.id] !== false)) &&
          !x.conflict
          ? {
              ...x,
              status: "Unclear",
              why: "New work awaiting your review",
              pending: true,
            }
          : holds[x.id]
            ? { ...x, status: "Unclear", why: "Flagged by you" }
            : proposals.has(x.id) && project.pending[x.id] === false
              ? { ...x, manual: true }
              : x,
      );
  }
  // Once a version is locked, even an unqualified new task needs a decision.
  const lock = project.versions.at(-1);
  if (lock)
    for (const x of all) {
      if (
        task(x) &&
        !lock.rows.some((r) => r.id === x.id) &&
        project.pending[x.id] !== false
      ) {
        x.pending = true;
        x.status = "Unclear";
        x.why = "Outside the locked scope";
      }
    }
  const main =
    all
      .filter((x) => x.field === "deliverable" && x.status === "Confirmed")
      .map((x) => x.quote)
      .join(" ") || sources[0];
  const needed: Field[] = [
    "deliverable",
    ...(web.test(main)
      ? ["pages" as const, "features" as const]
      : mobile.test(main)
        ? ["screens" as const, "features" as const]
        : creative.test(main)
          ? ["format" as const, "quantity" as const]
          : ["features" as const]),
    "due",
    "budget",
    "owner",
    "approver",
    "done",
  ];
  for (const f of needed)
    if (
      !all.some(
        (x) =>
          x.field === f ||
          (f === "pages" &&
            (x.field === "pageNames" ||
              (x.field === "deliverable" && /^landing page$/i.test(x.quote)))),
      )
    )
      all.push({
        id: "missing-" + f,
        field: f,
        status: "Missing",
        src: -1,
        start: -1,
        quote: "",
        why: "No clear answer found",
        group: f,
      });
  return {
    items: all.sort((a, b) => a.src - b.src || a.start - b.start),
    skipped,
    needed,
  };
}
export const sourceName = (src: number) =>
  src === 0 ? "Original request" : "Reply " + src;
export const tones = ["Friendly", "Formal", "Brief"] as const;
export type Tone = (typeof tones)[number];
export function questions(items: Finding[], tone: Tone) {
  const open = items.filter((x) => x.status !== "Confirmed");
  const order: Field[] = [
    "deliverable",
    "pages",
    "screens",
    "quantity",
    "pageNames",
    "features",
    "due",
    "format",
    "budget",
    "owner",
    "style",
    "constraint",
    "excluded",
    "responsibility",
    "other",
    "approver",
    "done",
  ];
  const priority = (x: Finding) =>
    x.conflict ? -10 : x.pending ? -5 : order.indexOf(x.field);
  const seen = new Set<string>();
  const list: { field: Field; id: string; text: string; topic: string }[] = [];
  for (const x of open.sort((a, b) => priority(a) - priority(b))) {
    const f = x.field,
      id = x.pending ? "proposal:" + x.id : x.conflict ? x.group : f;
    if (seen.has(id)) continue;
    seen.add(id);
    const matches = open.filter((a) =>
      x.pending
        ? a.id === x.id
        : x.conflict
          ? a.group === x.group
          : a.field === f && !a.conflict && !a.pending,
    );
    const quotes = matches
      .slice(0, 3)
      .filter((m) => m.quote)
      .map(
        (m) =>
          "“" + m.quote.slice(0, 120) + (m.quote.length > 120 ? "…" : "") + "”",
      )
      .join(" / ");
    const label = fields[f][0];
    let ask = fields[f][1] as string;
    if (x.pending)
      ask =
        "Would you like me to estimate " +
        quotes +
        " separately before adding it?";
    else if (x.conflict)
      ask = x.group.startsWith("scope:")
        ? "You mentioned " +
          quotes +
          ". Should this be included in the current scope?"
        : "Which " +
          label.toLowerCase() +
          " should I use, " +
          quotes.replaceAll(" / ", " or ") +
          "?";
    else if (quotes) {
      if (f === "other" && /deposit|advance|instalment/i.test(quotes))
        ask = "Is " + quotes + " included in the total project budget?";
      else if (f === "style")
        ask = "Could you share a reference for " + quotes + "?";
      else if (f === "due")
        ask = "What exact delivery date should we use for " + quotes + "?";
      else if (
        f === "features" ||
        f === "deliverable" ||
        f === "other" ||
        f === "excluded"
      )
        ask = "What should we include or leave out regarding " + quotes + "?";
      else ask = "You mentioned " + quotes + ". " + ask;
    }
    if (tone === "Brief")
      ask = x.pending
        ? "Quote " + quotes + " separately?"
        : x.conflict
          ? "Which applies: " + quotes + "?"
          : (quotes ? quotes + " — " : "") +
            ((
              {
                pages: "How many pages and which ones?",
                owner: "Who supplies content?",
                due: "Exact deadline?",
                done: "Acceptance criteria?",
                budget: "Budget range?",
                features: "Required features?",
                approver: "Who signs off?",
                style: "Design reference?",
                screens: "Which screens?",
                format: "Required file formats?",
                quantity: "How many?",
                deliverable: "Final deliverable?",
              } as Partial<Record<Field, string>>
            )[f] ?? "Please clarify?");

    if (tone === "Formal")
      ask = ask
        .replace("Could you share", "Would you provide")
        .replace("should I use", "should we use")
        .replace("do you need", "are required")
        .replace(
          "What budget range should I work within?",
          "What is the approved budget range?",
        )
        .replace(
          "What should users be able to do at launch?",
          "Which user functions are required at launch?",
        )
        .replace(
          "Who will give final approval?",
          "Who is authorised to give final approval?",
        )
        .replace("should we use for", "is intended by")
        .replace(
          "Should this be included in the current scope?",
          "Could you confirm whether this falls within the current scope?",
        );
    if (x.pending && x.swap)
      ask = x.swap.removal
        ? "Should we remove “" + x.swap.original + "” from the agreed work?"
        : "Should “" +
          x.quote +
          "” replace “" +
          x.swap.original +
          "”? I’ll check timing and cost first.";
    list.push({
      id,
      field: f,
      topic: x.pending ? "New work" : x.conflict ? "Conflict" : label,
      text: ask,
    });
  }
  if (
    list.length > 7 &&
    list.some((x) => x.id === "done") &&
    list.some((x) => x.id === "approver") &&
    open
      .filter((x) => x.field === "done" || x.field === "approver")
      .every((x) => x.status === "Missing")
  ) {
    const sign = list.find((x) => x.id === "approver")!;
    sign.text =
      tone === "Brief"
        ? "Who signs off, and on what criteria?"
        : tone === "Formal"
          ? "Who is authorised to approve delivery, and which acceptance criteria apply?"
          : "Who will sign off, and what will they check before approving the work?";
    sign.topic = "Approval and acceptance";
    sign.id = "approval-pair";
    list.splice(
      list.findIndex((x) => x.id === "done"),
      1,
    );
  }
  return list;
}
export function task(x: Finding) {
  return (
    [
      "deliverable",
      "features",
      "pages",
      "pageNames",
      "quantity",
      "screens",
      "format",
    ].includes(x.field) && x.status === "Confirmed"
  );
}
