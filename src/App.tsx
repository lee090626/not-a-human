import { useEffect } from 'react';
import { STRINGS } from './i18n';
import { useApp } from './session';
import { Game } from './ui/Game';
import { Landing } from './ui/Landing';

export default function App() {
  const app = useApp();
  useEffect(() => {
    document.documentElement.lang = app.lang;
    document.title = `${STRINGS[app.lang].checkbox} — ${STRINGS[app.lang].tagline}`;
  }, [app.lang]);
  return app.screen === 'landing' ? <Landing /> : <Game />;
}
