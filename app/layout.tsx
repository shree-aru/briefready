import "./styles.css";
export const metadata = {
  title: "BriefReady — Project brief review",
  description:
    "Check what a client confirmed, flag open questions and prepare an editable scope.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
