import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Zuloda Vitals Dashboard',
  description: 'Wearable vitals ingestion dashboard',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
