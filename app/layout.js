import "./globals.css";

export const metadata = {
  title: "AI Quiz Master",
  description: "Generate custom AI quizzes on any topic instantly",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
