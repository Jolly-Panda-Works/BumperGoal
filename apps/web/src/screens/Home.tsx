import { useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router';
import { carModelForTeam, progressionConfig } from '@flickkick/config';
import { levelProgress } from '@flickkick/rules';
import { popupState } from '../app/popupRoutes';
import { assetUrl } from '../game/art';
import { restrictedDebugModes } from '../services/gameVariant';
import { useLocalInventory } from '../services/localInventory';
import { useLocalProfile } from '../services/localProfile';
import { useOnline } from '../services/online';
import HomeCar from '../ui/HomeCar';
import { Dialog } from '../ui/components';
import { DailyRewardContent } from './Rewards';
import './home-rendered.css';

const homeArt = (name: string) => assetUrl(`redesign/home/${name}.webp`) + '?revision=3';
const sprite = (name: string) => <img className="rendered-home__sprite" src={homeArt(name)} alt="" />;

const initialAngle = { yaw: -33, pitch: 1, x: 0, y: 1 };
type CameraAngle = typeof initialAngle;

function readAngle(search: string): CameraAngle {
  const params = new URLSearchParams(search);
  const get = (name: keyof CameraAngle, min: number, max: number) => {
    const raw = params.get(name);
    const value = raw === null ? initialAngle[name] : Number(raw);
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : initialAngle[name];
  };
  return { yaw: get('yaw', -180, 180), pitch: get('pitch', -12, 65), x: get('x', -18, 18), y: get('y', -22, 22) };
}

const navigation = [
  { title: 'Home', to: '/home', art: 'home' },
  { title: 'Shop', to: '/shop', art: 'shop' },
  { title: 'League', to: '/league', art: 'league' },
  { title: 'Assets', to: '/locker', art: 'assets' },
  { title: 'Profile', to: '/profile', art: 'profile' },
] as const;

export function HomeScreen() {
  const location = useLocation();
  const profile = useLocalProfile();
  const inventory = useLocalInventory();
  const server = useOnline();
  const [daily, setDaily] = useState(false);
  const editingCamera = import.meta.env.DEV && new URLSearchParams(location.search).has('camera');
  const [angle, setAngle] = useState(() => readAngle(location.search));
  const [copyStatus, setCopyStatus] = useState('');
  async function copyAngle() {
    try {
      await navigator.clipboard.writeText(`Yaw ${angle.yaw}°, pitch ${angle.pitch}°, X ${angle.x}%, Y ${angle.y}%`);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Copy the values shown above.');
    }
  }
  const wallet = server.status === 'online' ? server.profile?.wallet : inventory;
  const xp = levelProgress(server.profile?.xp ?? profile.knownXP, progressionConfig);
  const model = carModelForTeam(profile.teamId);
  const carName = model.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  const dailyReady = inventory.lastDaily !== new Date().toDateString();

  return (
    <div className="screen rendered-home" lang="en" dir="ltr">
      <div className="rendered-home__frame" style={{
        '--car-offset-x': `${editingCamera ? angle.x : initialAngle.x}%`,
        '--car-offset-y': `${editingCamera ? angle.y : initialAngle.y}%`,
      } as CSSProperties}>
        <img className="rendered-home__stadium" src={homeArt('stadium')} alt="" />
        <img className="rendered-home__logo" src={homeArt('logo')} alt="BumperGoal" />

        <header aria-label="Wallet and settings">
          {(['coins', 'gems'] as const).map((currency) => {
            const amount = new Intl.NumberFormat('en-US', { notation: (wallet?.[currency] ?? 0) >= 1e5 ? 'compact' : 'standard' }).format(wallet?.[currency] ?? 0);
            return (
              <Link className={`rendered-home__wallet rendered-home__${currency}`} key={currency}
                to={`/shop?tab=currency&group=${currency}`} aria-label={`${wallet?.[currency] ?? 0} ${currency}`}>
                {sprite(currency)}<bdi>{amount}</bdi>
              </Link>
            );
          })}
          <Link className="rendered-home__settings" to="/settings" state={popupState(location)}
            aria-label="Settings" aria-haspopup="dialog">{sprite('settings')}</Link>
        </header>

        <div className="rendered-home__car" role="img" aria-label={carName}>
          <img src={assetUrl(`cars/${model}-preview.webp`)} alt="" />
          <HomeCar key={model} model={model} lobbyLighting angle={editingCamera ? angle : initialAngle} />
        </div>
        <div className="rendered-home__plate">
          {sprite('plate')}
          <button type="button" className="rendered-home__daily" aria-label="Daily rewards"
            aria-haspopup="dialog" onClick={() => setDaily(true)}>
            {dailyReady && <span className="rendered-home__reward-dot" aria-label="Available" />}
          </button>
          <Link className="rendered-home__driver" to="/profile">
            <b>{carName}</b>
            <span className="rendered-home__xp"><b aria-label={`Level ${profile.knownLevel}`}>{profile.knownLevel}</b>
              <progress aria-label="XP" max={xp.needed || 1} value={xp.needed ? xp.current : 1} />
            </span>
          </Link>
        </div>
        <Link className="rendered-home__change" to="/locker" aria-label="Change car">{sprite('change')}</Link>

        <Link className="rendered-home__primary" to={restrictedDebugModes ? '/play/local' : '/league'}
          state={restrictedDebugModes ? popupState(location) : undefined}
          aria-haspopup={restrictedDebugModes ? 'dialog' : undefined} aria-label="Play Online">{sprite('primary')}</Link>
        <Link className="rendered-home__practice" to="/play/ai" state={popupState(location)}
          aria-haspopup="dialog" aria-label="Practice">{sprite('practice')}</Link>
        <Link className="rendered-home__local" to="/play/local" state={popupState(location)}
          aria-haspopup="dialog" aria-label="Play Local">{sprite('local')}</Link>

        {editingCamera && (
          <section className="rendered-home__camera-editor" aria-label="Car camera editor">
            <strong>Car camera</strong>
            <label>
              <span>Yaw <output>{angle.yaw}°</output></span>
              <input type="range" min={-180} max={180} value={angle.yaw}
                onChange={(event) => {
                  setAngle({ ...angle, yaw: event.currentTarget.valueAsNumber });
                  setCopyStatus('');
                }} />
            </label>
            <label>
              <span>Pitch <output>{angle.pitch}°</output></span>
              <input type="range" min={-12} max={65} value={angle.pitch}
                onChange={(event) => {
                  setAngle({ ...angle, pitch: event.currentTarget.valueAsNumber });
                  setCopyStatus('');
                }} />
            </label>
            {(['x', 'y'] as const).map((axis) => (
              <label key={axis}>
                <span>{axis === 'x' ? 'Horizontal (X)' : 'Vertical (Y)'} <output>{angle[axis]}%</output></span>
                <input type="range" min={axis === 'x' ? -18 : -22} max={axis === 'x' ? 18 : 22}
                  step={0.5} value={angle[axis]} onChange={(event) => {
                    setAngle({ ...angle, [axis]: event.currentTarget.valueAsNumber });
                    setCopyStatus('');
                  }} />
              </label>
            ))}
            <div>
              <button type="button" onClick={() => { setAngle(initialAngle); setCopyStatus(''); }}>Reset</button>
              <button type="button" onClick={() => void copyAngle()}>Copy settings</button>
            </div>
            {copyStatus && <span role="status">{copyStatus}</span>}
          </section>
        )}
        <nav aria-label="Main navigation">
          {navigation.map(({ title, to, art }) => (
            <Link key={to} to={to} className={`rendered-home__nav-${art}`} aria-label={title}
              aria-current={art === 'home' ? 'page' : undefined}
              aria-disabled={art === 'league' && restrictedDebugModes || undefined}
              onClick={art === 'league' && restrictedDebugModes ? (event) => event.preventDefault() : undefined}>
              {sprite(art)}
            </Link>
          ))}
        </nav>
      </div>
      <Dialog open={daily} title="Daily rewards" className="arcade-daily-dialog daily-calendar-dialog"
        onClose={() => setDaily(false)}>
        <DailyRewardContent />
      </Dialog>
    </div>
  );
}

