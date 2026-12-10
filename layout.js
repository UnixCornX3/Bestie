import "./globals.css";
export const metadata = {
  title: "Bestie",
  manifest: "/manifest.json",
  icons: { apple: "/apple-icon.png" },
  appleWebApp: { capable: true, title: "Bestie", statusBarStyle: "black" },
};
export const viewport = { themeColor: "#120E0D", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=DM+Serif+Display&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
