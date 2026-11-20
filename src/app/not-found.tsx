import Link from "next/link";

export default function NotFound() {
  return (
    <html lang="ne">
      <body className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-foreground">
        <h2 className="text-2xl font-bold mb-4">
          पृष्ठ फेला परेन (Page Not Found)
        </h2>
        <p className="mb-4 text-muted-foreground">
          तपाईंले खोज्नुभएको पृष्ठ अवस्थित छैन।
        </p>
        <Link href="/" className="text-primary underline">
          गृहपृष्ठमा जानुहोस्
        </Link>
      </body>
    </html>
  );
}
