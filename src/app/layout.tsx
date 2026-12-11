import type { Metadata } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Modas Reyna — Control Boutique, Contabilidad y ROI',
  description:
    'Control contable, inventario por lotes, ROI por pieza, modelo CVU y sincronización gratuita en tiempo real con Google Sheets para tu tienda de ropa.',
};

const themeInitScript = `
(function () {
  try {
    var raw = localStorage.getItem('modas_reyna_v1_state') || localStorage.getItem('modacontrol_v3_friendly_state');
    if (raw) {
      var parsed = JSON.parse(raw);
      var theme = (parsed.settings && parsed.settings.theme) || parsed.theme;
      if (theme === 'dark') document.documentElement.classList.add('dark');
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark');
    }
  } catch (_) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${playfair.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen overflow-x-hidden selection:bg-fuchsia-200 selection:text-fuchsia-950 dark:selection:bg-fuchsia-900 dark:selection:text-fuchsia-100">
        {children}
      </body>
    </html>
  );
}
