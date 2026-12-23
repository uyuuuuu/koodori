import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Koodori } from 'koodori/react';
import './globals.css';

export const metadata: Metadata = { title: 'よりみち 東京の展覧会', description: '架空の展覧会案内。Koodoriで動きを付けるためのデモ。' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ja"><body>{children}<Koodori /></body></html>;
}
