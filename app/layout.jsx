import "./globals.css";

export const metadata = {
  title: "NDY-OS | KingMaim AI",
  description: "A modern virtual desktop experience powered by NDY-OS and KingMaim AI.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
