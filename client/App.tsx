import { useEffect, useState } from 'react';
import { api, fa } from './lib/api';
import { MagicLayer } from './effects/MagicLayer';
import { setSound } from './effects/sound';
import { Entrance } from './pages/Entrance';
import { AcademyMap } from './pages/AcademyMap';
import { Puzzles } from './pages/Puzzles';
import { SqlChamber } from './pages/SqlChamber';
import { Personality } from './pages/Personality';
import { Profile } from './pages/Profile';
import { Loading, ErrorBox } from './components/Status';
import { Sigil } from './components/Sigil';
import type { Me } from '../shared/types';

const TITLES: Record<string, string> = { '': 'دروازه', map: 'نقشه', riddles: 'تالار معما', sql: 'تالار SQL', personality: 'تالار شخصیت', profile: 'دفتر من' };
const read = () => location.hash.replace(/^#\/?/, '');

export function App() {
  const [me, setMe] = useState<Me | null>(null), [error, setError] = useState(''), [route, setRoute] = useState(read()), [sound, setS] = useState(false);
  const load = () => { setError(''); api<Me>('/session', {}).then(setMe).catch(e => setError(e.message)); };
  useEffect(() => { load(); const h = () => setRoute(read()); addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  const go = (r: string) => { location.hash = '/' + r; };
  const allowed = (r: string) => r === 'profile' || r === 'map' || me?.rooms.find(x => x.id === r)?.status === 'open';
  const page = !me ? '' : route === '' || !(route in TITLES) || !me.entered ? '' : allowed(route) ? route : 'map';
  useEffect(() => { document.title = `${TITLES[page]} | آرکانوم`; scrollTo(0, 0); document.querySelector<HTMLElement>('#view')?.focus({ preventScroll: true }); }, [page]);
  return (<>
    <MagicLayer />
    <a className="skip-link" href="#view" onClick={e => { e.preventDefault(); document.getElementById('view')?.focus(); }}>پرش به محتوا</a>
    {me && page !== '' && <header className="topbar">
      <a href="#/" className="logo" aria-label="دروازهٔ آرکانوم"><Sigil size={34} lit={1} /><span dir="ltr">ARCANUM</span></a>
      <nav aria-label="منوی اصلی"><a href="#/map" aria-current={page === 'map' ? 'page' : undefined}>نقشه</a><a href="#/profile" aria-current={page === 'profile' ? 'page' : undefined}>دفتر من</a></nav>
      <span className="xp">سطح {fa(me.level)} · {fa(me.xp)} امتیاز</span>
    </header>}
    <button className="sound" aria-pressed={sound} aria-label={sound ? 'صدا روشن' : 'صدا خاموش'} onClick={() => { setSound(!sound); setS(!sound); }}><b aria-hidden="true">{sound ? '♪' : '♩'}</b> <span>{sound ? 'صدا روشن' : 'صدا خاموش'}</span></button>
    <div id="view" tabIndex={-1} key={page}>
      {error ? <ErrorBox text={error} retry={load} /> : !me ? <Loading />
        : page === '' ? <Entrance me={me} onMe={setMe} onDone={() => go('map')} />
        : page === 'map' ? <AcademyMap me={me} go={go} />
        : page === 'riddles' ? <Puzzles onMe={setMe} />
        : page === 'sql' ? <SqlChamber onMe={setMe} />
        : page === 'personality' ? <Personality me={me} onMe={setMe} />
        : <Profile me={me} onMe={setMe} />}
    </div>
  </>);
}
