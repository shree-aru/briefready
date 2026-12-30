// GitHub Pages project sites mount the static export below /<repository>.
const basePath = process.env.PAGES_BASE_PATH || "";
if (basePath && !/^\/[A-Za-z0-9_.-]+$/.test(basePath)) {
  throw new Error("PAGES_BASE_PATH must be empty or a single /repository path.");
}
if (basePath && process.env.NEXT_PUBLIC_OPTIONAL_AI === "1") {
  throw new Error("Optional AI requires a server at the domain root.");
}
export default {
  basePath,
  ...(process.env.NEXT_PUBLIC_OPTIONAL_AI === "1" ? {} : { output: "export" }),
  devIndicators: false,
  poweredByHeader: false,
  images: { unoptimized: true },
};
