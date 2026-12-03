import "./globals.css";

export const metadata = {
  title: "KingMaim AI",
  description: "A personal AI workspace powered by Puter.js.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
