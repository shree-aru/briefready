import type { Profile } from "./review";
type Option = [string, string, string, string, RegExp];
export type Kind = Exclude<Profile, "Auto">;
const revisions: Option = [
  "revisions",
  "Revision limit",
  "How many rounds of revisions should the price include?",
  "How many revision rounds?",
  /\b(?:\d+|one|two|three|four|no) (?:rounds? of )?revisions?\b/i,
];
export const library: Record<Kind, Option[]> = {
  Website: [
    [
      "host",
      "Domain & hosting",
      "Who will provide the domain, hosting and launch access?",
      "Who handles hosting and the domain?",
      /\b(?:we|i|client|you) (?:will )?(?:provide|manage|cover|handle|supply).{0,24}(?:hosting|domain)|hosted on\b/i,
    ],
    [
      "search",
      "Search visibility",
      "Should launch include search optimisation or a redirect plan for old URLs?",
      "SEO or redirects at launch?",
      /\b(?:no SEO|include SEO|SEO included|redirect plan)\b/i,
    ],
    [
      "support",
      "Maintenance",
      "Who will handle updates and fixes after launch, and for how long?",
      "Who maintains the site after launch?",
      /\b(?:no maintenance|\d+ (?:days?|months?) of (?:support|maintenance))\b/i,
    ],
    revisions,
  ],
  "Brand design": [
    revisions,
    [
      "masters",
      "Source files",
      "Which editable files and export formats do you need at handover?",
      "Which source files and exports?",
      /\b(?:editable|source) files?\b/i,
    ],
    [
      "usage",
      "Usage rights",
      "Where will the design be used, and what licensing or ownership terms do you need?",
      "Where will the design be used?",
      /\b(?:exclusive licence|worldwide rights|full ownership)\b/i,
    ],
    [
      "concepts",
      "Design concepts",
      "How many initial concepts should we explore before refining one?",
      "How many initial concepts?",
      /\b(?:\d+|one|two|three) (?:initial )?concepts?\b/i,
    ],
  ],
  Video: [
    [
      "runtime",
      "Runtime",
      "How long should each finished edit run?",
      "Target duration per edit?",
      /\b\d+[ -]?(?:secs?|seconds?|minutes?|mins?)\b/i,
    ],
    [
      "captions",
      "Captions",
      "Do you need subtitles, and in which languages?",
      "Subtitles and languages?",
      /\bno (?:subtitles|captions)|\b(?:english|hindi|spanish) (?:subtitles|captions)/i,
    ],
    [
      "resolution",
      "Video exports",
      "What resolution and aspect ratio should I export for each platform?",
      "Resolution and aspect ratios?",
      /\b(?:4k|1080p|720p)\b.*\d+:\d+/i,
    ],
    [
      "footage",
      "Footage",
      "Who will supply the raw footage and cleared music?",
      "Who provides footage and music?",
      /\b(?:we|i|client) (?:will )?(?:provide|send|supply).{0,24}footage/i,
    ],
    revisions,
  ],
  "Mobile app": [
    [
      "platforms",
      "Target platforms",
      "Which devices and operating systems must the first release support?",
      "iOS, Android or both?",
      /\b(?:android|ios) only|\bandroid and ios|\bios and android\b/i,
    ],
    [
      "access",
      "Authentication",
      "How should people sign in, and which roles need different access?",
      "Sign-in methods and roles?",
      /\b(?:no login|guest only|no sign.in|without login)\b/i,
    ],
    [
      "stores",
      "App store release",
      "Who owns the store accounts and will handle submission and review feedback?",
      "Who submits the app?",
      /\b(?:we|you|client) will (?:publish|submit) (?:the )?app\b/i,
    ],
    revisions,
  ],
  "Social media": [
    [
      "cadence",
      "Posting frequency",
      "How many posts or reels should go live each week on each channel?",
      "Posts per channel per week?",
      /\b(?:daily|weekly|monthly|per week|per month|every day)\b/i,
    ],
    [
      "channels",
      "Channels",
      "Which channels and formats should the content cover?",
      "Which channels and formats?",
      /\b(?:instagram|linkedin|tiktok|facebook) only\b/i,
    ],
    [
      "assets",
      "Content ownership",
      "Who supplies the assets and who owns the finished posts?",
      "Who supplies and owns the content?",
      /\b(?:owns?|retain|transfer).{0,20}(?:rights|content|posts)/i,
    ],
    [
      "posting",
      "Publishing",
      "Who approves and schedules the posts, and is comment moderation included?",
      "Who posts and moderates?",
      /\b(?:we|i|you|client) will (?:post|publish|schedule)\b/i,
    ],
  ],
  General: [
    revisions,
    [
      "handoff",
      "Handover",
      "What should I hand over at the end, and who takes over support?",
      "What does handover include?",
      /\bhandover includes\b/i,
    ],
  ],
};

export const topicTitles = new Map(
  Object.values(library)
    .flat()
    .map(([slug, title]) => ["guide:" + slug, title]),
);
