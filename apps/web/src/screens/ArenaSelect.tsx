import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { popupState } from '../app/popupRoutes';
import { RenderedGameHeader } from '../ui/RenderedGameHeader';
import { arenaPrize, arenasConfig, rulesConfig } from '@flickkick/config';
import { arenaCoverUrl, assetUrl } from '../game/art';
import { arenaName } from '../i18n/arenaName';
import './arena-rendered.css';

const builtInArt = new Set(['park', 'city', 'coast', 'capital', 'legends']);
const artwork = (name: string) => assetUrl(`redesign/arena/${name}.webp`);
const amount = new Intl.NumberFormat('en-US');

type Props = {
  coins: number;
  gems: number;
  level: number;
  online: boolean;
  initialArena: number;
  onBack: () => void;
  onPlay: (id: string) => void;
};

export function ArenaSelect({ coins, gems, level, online, initialArena, onBack, onPlay }: Props) {
  const { t } = useTranslation('translation', { lng: 'en' });
  const list = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    const row = list.current;
    const card = row?.children[initialArena] as HTMLElement | undefined;
    if (row && card) row.scrollLeft = card.offsetLeft - (row.clientWidth - card.clientWidth) / 2;
  }, [initialArena]);

  function browse(direction: number) {
    const row = list.current;
    if (!row) return;
    row.scrollBy({
      left: direction * row.clientWidth / 3,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return (
    <section className="rendered-arena" aria-labelledby="arena-select-title" lang="en" dir="ltr">
      <div className="rendered-game-frame rendered-arena__frame">
        <header className="rendered-arena__header">
          <button type="button" className="rendered-arena__back" onClick={onBack} aria-label="Back">
            <img src={artwork('back')} alt="" />
          </button>
          <h1 id="arena-select-title" className="rendered-arena__title">Arena Select</h1>
        </header>
        <RenderedGameHeader coins={coins} gems={gems} settingsState={popupState(location)} />
        <div className="rendered-arena__list" ref={list} aria-label="Arenas" tabIndex={0}>
          {arenasConfig.arenas.map((arena, index) => {
            const locked = level < arena.minLevel;
            const canPlay = !locked && online && coins >= arena.entryFee;
            const name = arenaName(arena.id, t, 'en');
            return (
              <article key={arena.id} className="rendered-arena__card" data-featured={index === initialArena}>
                <h2><span title={name}>{name}</span></h2>
                <div className="rendered-arena__cover">
                  <img src={builtInArt.has(arena.id) ? artwork(arena.id) : arenaCoverUrl(arena)} alt="" />
                  {locked && <img className="rendered-arena__lock" src={artwork('lock')} alt="" />}
                </div>
                <dl>
                  <div><dt>Entry:</dt><dd><img src={artwork('coin')} alt="" />{amount.format(arena.entryFee)}</dd></div>
                  <div><dt>Prize:</dt><dd><img src={artwork('coin')} alt="" />{amount.format(arenaPrize(arena))}</dd></div>
                </dl>
                <button type="button" className="rendered-arena__play" disabled={!canPlay}
                  aria-label={canPlay ? `Play ${name}` : undefined} onClick={() => onPlay(arena.id)}>
                  {canPlay && <img src={artwork('play-icon')} alt="" />}
                  {locked ? `Locked · Lv. ${arena.minLevel}` : !online ? 'Offline' : coins < arena.entryFee ? 'Not enough coins' : 'Play'}
                </button>
              </article>
            );
          })}
        </div>
        <footer className="rendered-arena__footer">
          <button type="button" onClick={() => browse(-1)} aria-label="Previous arenas"><img src={artwork('back')} alt="" /></button>
          <p>{online ? `${rulesConfig.goalsToWin} goals to win` : 'Connect to play online'}</p>
          <button type="button" onClick={() => browse(1)} aria-label="More arenas"><img src={artwork('back')} alt="" /></button>
        </footer>
      </div>
    </section>
  );
}

