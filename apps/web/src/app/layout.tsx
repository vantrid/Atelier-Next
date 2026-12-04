import type { Metadata } from 'next';
import '@fontsource-variable/manrope';
import '@fontsource-variable/newsreader';
import './globals.css';
import './commerce.css';
import './ai-platform.css';
import './saas.css';

export const metadata: Metadata = {
  title: 'Atelier AI Commerce',
  description: 'Không gian quản lý cửa hàng của Atelier AI Commerce.',
};

export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="vi"><body>{children}</body></html>;
}
