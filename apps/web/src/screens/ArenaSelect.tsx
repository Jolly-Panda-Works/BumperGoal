import { useEffect, useRef, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { popupState } from '../app/popupRoutes';
import { RenderedGameHeader } from '../ui/RenderedGameHeader';
import { arenaPrize, arenasConfig } from '@flickkick/config';
import { arenaCoverUrl, assetUrl } from '../game/art';
import { arenaName } from '../i18n/arenaName';
import './arena-rendered.css';

const builtInArt = new Set(['park', 'city', 'coast', 'capital', 'legends']);
const artwork = (name: string) => assetUrl(`redesign/arena/${name}.webp`) + '?revision=3';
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
  const drag = useRef<{ pointerId: number; x: number; scrollLeft: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const snapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (start?.pointerId !== event.pointerId) return;
    drag.current = null;
    if (!start.moved) return;

    const row = event.currentTarget;
    const maximum = row.scrollWidth - row.clientWidth;
    const current = row.scrollLeft;
    const destination = Array.from(row.children).reduce((nearest, card) => {
      const stop = Math.min(maximum, (card as HTMLElement).offsetLeft);
      return Math.abs(stop - current) < Math.abs(nearest - current) ? stop : nearest;
    }, 0);

    if (Math.abs(current - destination) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      row.scrollLeft = destination;
      delete row.dataset.dragging;
      return;
    }

    row.dataset.dragging = 'settling';
    row.scrollTo({ left: destination, behavior: 'smooth' });
    clearTimeout(snapTimer.current);
    snapTimer.current = setTimeout(() => {
      delete row.dataset.dragging;
    }, 650);
  }

  useEffect(() => () => clearTimeout(snapTimer.current), []);
  const location = useLocation();

  useEffect(() => {
    const row = list.current;
    const card = row?.children[initialArena] as HTMLElement | undefined;
    if (row && card) row.scrollLeft = card.offsetLeft - (row.clientWidth - card.clientWidth) / 2;
  }, [initialArena]);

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
        <div
          className="rendered-arena__list"
          ref={list}
          aria-label="Arenas"
          tabIndex={0}
          onDragStart={(event) => event.preventDefault()}
          onPointerDown={(event) => {
            suppressClick.current = false;
            clearTimeout(snapTimer.current);
            const row = event.currentTarget;
            if (row.dataset.dragging === 'settling') {
              row.scrollTo({ left: row.scrollLeft, behavior: 'instant' });
              delete row.dataset.dragging;
            }
            if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
            drag.current = {
              pointerId: event.pointerId,
              x: event.clientX,
              scrollLeft: event.currentTarget.scrollLeft,
              moved: false,
            };
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (!start || start.pointerId !== event.pointerId) return;
            if ((event.buttons & 1) === 0) {
              finishDrag(event);
              return;
            }
            const delta = event.clientX - start.x;
            const row = event.currentTarget;
            if (!start.moved) {
              if (Math.abs(delta) < 6) return;
              start.moved = true;
              suppressClick.current = true;
              row.dataset.dragging = 'true';
              row.setPointerCapture(event.pointerId);
            }
            row.scrollLeft = start.scrollLeft - delta;
          }}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onLostPointerCapture={finishDrag}
          onScrollEnd={(event) => {
            if (event.currentTarget.dataset.dragging !== 'settling') return;
            clearTimeout(snapTimer.current);
            delete event.currentTarget.dataset.dragging;
          }}
          onClickCapture={(event) => {
            if (!suppressClick.current || event.detail === 0) return;
            suppressClick.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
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
                  {locked ? `Locked · Lv. ${arena.minLevel}` : !online ? 'Offline' : coins < arena.entryFee ? 'Not enough coins' : null}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

