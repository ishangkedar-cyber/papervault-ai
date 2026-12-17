import "./globals.css";

export const metadata = {
  title: "PaperVault AI — School Exam Archive & AI Answer Bank",
  description: "Crowdsourced school question papers with instant AI answer banks and exam predictions.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-[#070b14] text-slate-100 antialiased">{children}</body>
    </html>
  );
}
