import { useEffect, useRef } from 'react';
import { carModelForTeam } from '@flickkick/config';
import { assetUrl, avatarUrl } from '../game/art';
import type { MatchPreview } from './Matchmaking';
import './matchmaking-rendered.css';

const art = (name: string) => assetUrl(`redesign/matchmaking/${name}.webp`);
const coin = assetUrl('redesign/arena/coin.webp');
const number = new Intl.NumberFormat('en-US');

type Props = {
  player: { name: string; teamId: string; level: number };
  opponent?: MatchPreview['opponent'];
  arena: string;
  fee: number;
  prize: number;
  status: string;
  detail?: string;
  error?: string;
  onRetry?: () => void;
  onCancel: () => void;
};

export function RenderedMatchmaking({ player, opponent, arena, fee, prize, status, detail, error, onRetry, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="rendered-matchmaking"
      aria-label="Matchmaking"
      lang="en"
      dir="ltr"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <div className="rendered-game-frame rendered-matchmaking__frame">
        <img className="rendered-matchmaking__stadium" src={art('backdrop')} alt="" />
        <header className="rendered-matchmaking__header">
          <h1><img src={art('title')} alt="Matchmaking" /></h1>
          <p>{arena}</p>
        </header>

        <div className="rendered-matchmaking__versus">
          <article className="rendered-matchmaking__card">
            <img className="rendered-matchmaking__card-art rendered-matchmaking__card-art--self" src={art('blue')} alt="" />
            <h2>You</h2>
            <img className="rendered-matchmaking__vehicle"
              src={assetUrl(`cars/${carModelForTeam(player.teamId)}-preview.webp`)} alt="" />
            <p><bdi>{player.name}</bdi><span>Level {number.format(player.level)}</span></p>
          </article>

          <img className="rendered-matchmaking__vs" src={art('vs')} alt="versus" />

          <article className="rendered-matchmaking__card">
            <img className="rendered-matchmaking__card-art" src={art('blue')} alt="" />
            <h2>{opponent ? 'Opponent' : error ? 'Search unavailable' : 'Searching…'}</h2>
            <img className={opponent ? 'rendered-matchmaking__avatar' : 'rendered-matchmaking__vehicle'}
              src={opponent ? avatarUrl(opponent.avatarId) : art('blank')} alt="" />
            <p>
              {opponent && <><bdi>{opponent.name}</bdi><span>Level {number.format(opponent.level)}{opponent.isBot ? ' · Bot' : ''}</span></>}
            </p>
          </article>
        </div>

        <dl className="rendered-matchmaking__stakes">
          <div><dt>Entry</dt><dd><img src={coin} alt="" />{number.format(fee)}</dd></div>
          <div><dt>Prize</dt><dd><img src={coin} alt="" />{number.format(prize)}</dd></div>
        </dl>

        <div className="rendered-matchmaking__status" role="status">
          <strong>{status}</strong>{detail && <span>{detail}</span>}
          {error && <span className="rendered-matchmaking__error">{error}</span>}
        </div>

        <div className="rendered-matchmaking__actions">
          <button type="button" className="rendered-matchmaking__cancel" onClick={onCancel} aria-label="Cancel" autoFocus>
            <img src={art('cancel')} alt="" />
          </button>
          {onRetry && <button type="button" className="rendered-matchmaking__retry" onClick={onRetry}>Retry</button>}
        </div>
      </div>
    </dialog>
  );
}

