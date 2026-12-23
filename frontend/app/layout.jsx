import './globals.css';
export const metadata = {
  title: 'Abdrahamane KONATE | Full Stack & DevOps',
  description: 'Portfolio d’Abdrahamane KONATE : développement Full Stack, automatisation, Linux, infrastructure et DevOps. Découvrez ses projets et son parcours.',
  icons: {icon:'/icon.svg'},
};
export default function RootLayout({children}) {
  return <html lang="fr"><body>{children}</body></html>;
}
