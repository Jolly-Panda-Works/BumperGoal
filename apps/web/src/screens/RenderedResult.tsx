import { carModelForTeam } from '@flickkick/config';
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { assetUrl } from '../game/art';
import type { MatchOutcome } from '../services/matchSession';
import HomeCar from '../ui/HomeCar';
import './result-rendered.css';

const art = (name: string) => assetUrl(`redesign/result/${name}.webp`);
const format = new Intl.NumberFormat('en-US');
const signed = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' });

const fireworkSparks = Array.from({ length: 16 }, (_, index) => ({
  '--spark-angle': `${index * 22.5}deg`,
  '--spark-reach': `${index % 2 === 0 ? 13 : 9}cqh`,
}) as CSSProperties);

const defaultCar = { yaw: 45, pitch: 0, size: 119, x: 0, y: -2 };
type CarSettings = typeof defaultCar;

const carControls: { field: keyof CarSettings; label: string; min: number; max: number; unit: string }[] = [
  { field: 'yaw', label: 'Yaw', min: -180, max: 180, unit: '°' },
  { field: 'pitch', label: 'Pitch', min: -35, max: 55, unit: '°' },
  { field: 'size', label: 'Size', min: 45, max: 150, unit: '%' },
  { field: 'x', label: 'X', min: -20, max: 20, unit: '%' },
  { field: 'y', label: 'Y', min: -25, max: 25, unit: '%' },
];

function readCarSettings(storageKey: string): CarSettings {
  const settings = { ...defaultCar };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<CarSettings>;
    for (const { field, min, max } of carControls) {
      const value = saved?.[field];
      if (typeof value === 'number' && value >= min && value <= max) settings[field] = value;
    }
  } catch {
    // The preview remains usable when storage is disabled.
  }
  return settings;
}

type Props = {
  outcome: MatchOutcome;
  statsUrl: string;
  reason?: string;
  review: boolean;
  onRematch: () => void;
};

export function RenderedResult({ outcome, statsUrl, reason, review, onRematch }: Props) {
  const { setup, state, side, rewards } = outcome;
  const winner = state.result?.winner;
  const won = winner === side || Boolean(winner && setup.mode === 'local_pvp');
  const defeated = Boolean(winner) && !won;
  const editingCar = review && new URLSearchParams(location.search).has('camera');
  const storageKey = defeated ? 'bumper-result-car-v2-loss' : 'bumper-result-car-v2-win';
  const [drafts, setDrafts] = useState<Record<string, CarSettings>>({});
  const car = editingCar ? drafts[storageKey] ?? readCarSettings(storageKey) : defaultCar;
  const setCar = (settings: CarSettings) => {
    setDrafts((previous) => ({ ...previous, [storageKey]: settings }));
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      // The in-memory draft still updates when storage is disabled.
    }
  };
  const winnerName = winner ? state.players.find((player) => player.side === winner)?.displayName : undefined;
  const title = !winner ? 'Match complete' : setup.mode === 'local_pvp' ? `${winnerName ?? 'Winner'} wins!` : won ? 'Winner!' : 'Defeat';
  const displayCar = state.players.find((player) => player.side === (winner ?? side)) ?? state.players[0];
  const model = carModelForTeam(displayCar.teamId);
  const online = setup.mode === 'online';
  // Mirror the same camera order as the live scoreboard.
  const left = state.players[side === 'R' ? 0 : 1];
  const right = state.players[side === 'R' ? 1 : 0];
  const entries = rewards && !setup.friendMatch ? [
    { label: 'XP', value: rewards.xp, icon: art('xp') },
    { label: 'Coins', value: online ? rewards.prize : rewards.coins, icon: assetUrl('redesign/arena/coin.webp') },
    ...(rewards.gems > 0 ? [{ label: 'Gems', value: rewards.gems, icon: art('gems') }] : []),
  ] : [];

  return (
    <main className="rendered-result" lang="en" dir="ltr">
      <div className="rendered-game-frame rendered-result__frame" data-won={won} data-defeated={defeated}>
        <img className="rendered-result__scene" src={defeated ? assetUrl('redesign/result/scene-defeat.png') : art('scene')} alt="" />
        <div className="rendered-result__vehicle" style={{
          '--result-car-x': `${car.x}cqw`,
          '--result-car-y': `${car.y}cqh`,
          scale: car.size / 100,
        } as CSSProperties} role="img" aria-label={`${displayCar.displayName}’s car`}>
          <img src={assetUrl(`cars/${model}-preview.webp`)} alt="" />
          <HomeCar model={model} lobbyLighting angle={car} spotlight={defeated ? 0xff453a : 0x54dfff} />
        </div>

        {editingCar && (
          <details className="rendered-result__car-editor" open>
            <summary>{defeated ? 'Defeat' : 'Win'} car settings</summary>
            <nav aria-label="Result preview">
              <a href="?review=win&camera" aria-current={defeated ? undefined : 'page'}>Win</a>
              <a href="?review=loss&camera" aria-current={defeated ? 'page' : undefined}>Defeat</a>
            </nav>
            {carControls.map(({ field, label, min, max, unit }) => (
              <label key={field}>
                <span>{label}</span>
                <input type="range" min={min} max={max} value={car[field]}
                  onChange={(event) => setCar({ ...car, [field]: event.currentTarget.valueAsNumber })} />
                <output>{car[field]}{unit}</output>
              </label>
            ))}
            <input className="rendered-result__car-values" aria-label="Settings to copy" readOnly
              value={`Yaw ${car.yaw}°, Pitch ${car.pitch}°, Size ${car.size}%, X ${car.x}%, Y ${car.y}%`}
              onFocus={(event) => event.currentTarget.select()} />
            <button type="button" onClick={() => setCar(defaultCar)}>Reset</button>
          </details>
        )}
        {won && (
          <div className="rendered-result__fireworks" aria-hidden="true">
            {[0, 1, 2].map((burst) => (
              <div className="rendered-result__burst" key={burst}>
                {fireworkSparks.map((style, spark) => <i key={spark} style={style} />)}
              </div>
            ))}
          </div>
        )}
        <section className="rendered-result__panel" aria-labelledby="result-title">
          <img className="rendered-result__panel-art" src={art('panel')} alt="" />
          <div className="rendered-result__summary">
            <h1 id="result-title" title={title}>
              {won && <img src={art('cup')} alt="" />}
              <span>{title}</span>
            </h1>
            <div className="rendered-result__score">
              <img src={assetUrl('redesign/match/score.webp')} alt="" />
              <bdi title={left.displayName}>{left.displayName}</bdi>
              <strong aria-label={`${left.displayName} ${state.score[left.side]}, ${right.displayName} ${state.score[right.side]}`}>
                {format.format(state.score[left.side])} – {format.format(state.score[right.side])}
              </strong>
              <bdi title={right.displayName}>{right.displayName}</bdi>
            </div>

            <div className="rendered-result__rewards">
              {!!entries.length && (
                <dl aria-label="Rewards">
                  {entries.map(({ label, value, icon }) => (
                    <div key={label}>
                      <img src={icon} alt="" /><dd>{signed.format(value)}</dd><dt>{label}</dt>
                    </div>
                  ))}
                </dl>
              )}
              {online && !setup.friendMatch && (
                rewards ? (
                  <p>
                    Entry {signed.format(-rewards.entryFee)} coins
                    {rewards.levelAfter > rewards.levelBefore && <> · Level {format.format(rewards.levelAfter)} reached</>}
                    {rewards.coins > rewards.prize && <> · Bonus {signed.format(rewards.coins - rewards.prize)} coins</>}
                  </p>
                ) : <p>Rewards pending</p>
              )}
              {reason && <p>{reason}</p>}
            </div>

            <div className="rendered-result__actions">
              <button onClick={onRematch} type="button" aria-label="Rematch"><img src={art('rematch')} alt="" /></button>
              <Link to="/home" aria-label="Home"><img src={art('home')} alt="" /></Link>
            </div>
            {review
              ? <span className="rendered-result__stats" aria-disabled="true"><img src={art('stats')} alt="Match stats" /></span>
              : <Link className="rendered-result__stats" to={statsUrl} aria-label="Match stats"><img src={art('stats')} alt="" /></Link>}
          </div>
        </section>
      </div>
    </main>
  );
}
