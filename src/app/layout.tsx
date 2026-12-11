import type { ReactNode } from 'react';
import './globals.css';

export const metadata = { title: 'Craps Trainer', description: 'Learn craps with pretend money.' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
