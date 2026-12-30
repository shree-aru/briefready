import "./styles.css";
export const metadata = {
  title: "BriefReady — Client briefs and scope changes",
  description:
    "Turn client messages into a quote-linked brief. Lock the scope, review replies and estimate extra work in your browser.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
