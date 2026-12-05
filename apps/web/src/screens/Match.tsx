import { useCallback, useEffect, useRef, useState } from 'react';
import { WorldProvider, useTrait } from 'koota/react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { cosmetics, rulesConfig } from '@flickkick/config';
import { profileById, type MatchEvent, type MatchState, type PlayerInfo, type Side } from '@flickkick/rules';
import { createAIClient } from '../game/aiClient';
import { assetUrl, themeOf } from '../game/art';
import { GameHost } from '../game/GameHost';
import { CarSelect } from './CarSelect';
import { GoalFeedback } from '../ui/GoalFeedback';
import { MatchController } from '../game/MatchController';
import { OnlineMatchController } from '../game/OnlineMatchController';
import type { MatchDriver } from '../game/driver';
import { connect, refreshProfile } from '../services/online';
import { HudTrait, MatchTrait } from '../game/ecs/traits';
import { resolveTeams } from '../game/theme';
import { formatNumber } from '../i18n';
import { beginLocalRanked, settleLocalRanked, settleLocalPractice } from '../services/localRanked';
import { ownsLocal } from '../services/localInventory';
import { profileStore, recordLocalMatch, useLocalProfile } from '../services/localProfile';
import { matchSession, type MatchSetup } from '../services/matchSession';
import { settingsStore, useSettings } from '../services/settings';
import { useVoice, type VoicePeer, type VoiceState } from '../services/voice';
import { voiceChat } from '../services/voiceChat';
import { AudioUnlock, MicButton, VoiceBadge } from '../ui/VoiceControls';
import { VoicePeerDialog } from '../ui/VoicePeerDialog';
import { enterMatchMode, leaveMatchMode } from '../services/device';
import { createSim } from '../services/sim';
import { Avatar, Button, ConfirmDialog, Dialog, ErrorState, IconButton, Spinner, Toggle } from '../ui/components';
import { IconPause } from '../ui/icons';
import { ArcadeIcon } from '../ui/ArcadeIcon';
import { rakhtkan } from '../services/gameVariant';
import { toast } from '../ui/toast';
import './match-rendered.css';

const BOT_NAME = 'FlickBot';
const END_DELAY_MS = 1600;

function buildController(setup: MatchSetup, sim: Awaited<ReturnType<typeof createSim>>, review = false): MatchController {
  if (setup.mode === 'online' && !setup.localBot) throw new Error('online matches use OnlineMatchController');
  const profile = profileStore.get();
  const freeTeams = cosmetics.teams.filter((t) => t.price === null && !t.dailyReward).map((t) => t.id);
  const opponentTeam = freeTeams.find((id) => id !== profile.teamId) ?? freeTeams[0]!;
  const [, right] = resolveTeams(setup.teams?.[0] ?? profile.teamId, setup.teams?.[1] ?? opponentTeam);
  const me: Omit<PlayerInfo, 'side'> = {
    id: 'local',
    displayName: setup.names?.[0] ?? profile.displayName,
    level: profile.knownLevel,
    teamId: setup.teams?.[0] ?? profile.teamId,
    isBot: false,
  };
  const formation =
    cosmetics.formations.find((f) => f.id === profile.formationId && ownsLocal('formations', f.id)) ??
    cosmetics.formations[0]!;
  const selectedRules =
    setup.mode === 'tutorial'
      ? rulesConfig
      : { ...rulesConfig, formation: formation.positions, opponentFormation: rulesConfig.formation };
  const seed = (crypto.getRandomValues(new Uint32Array(1))[0] ?? Date.now()) >>> 0;
  const matchId = setup.localBot ? setup.matchId! : `local-${Date.now().toString(36)}`;

  if (setup.mode === 'local_pvp') {
    return new MatchController({
      rules: selectedRules,
      matchId,
      mode: 'local_pvp',
      sim,
      seed,
      humanSides: ['L', 'R'],
      turnTimeMs: review ? 120_000 : undefined,
      players: [
        me,
        { id: 'local-2', displayName: setup.names?.[1] ?? 'Player 2', level: 1, teamId: right.id, isBot: false },
      ],
    });
  }
  const aiProfile = profileById(setup.aiProfileId ?? 'rookie');
  return new MatchController({
    rules: selectedRules,
    matchId,
    mode: setup.mode === 'online' ? 'local_ai' : setup.mode,
    sim,
    seed,
    humanSides: ['L'],
    ai: { side: 'R', profile: aiProfile, client: createAIClient(sim) },
    players: [
      me,
      {
        id: `bot-${aiProfile.id}`,
        displayName: setup.names?.[1] ?? BOT_NAME,
        level: profile.knownLevel,
        teamId: right.id,
        isBot: true,
      },
    ],
    turnTimeMs: setup.mode === 'tutorial' ? null : rulesConfig.turnTimeMs,
  });
}

/** F-07: the match. React renders the HUD; Phaser renders the board. */
export function MatchScreen({ initialSetup, review = false }: { initialSetup?: MatchSetup; review?: boolean }) {
  const navigate = useNavigate();
  const setup = initialSetup ?? matchSession.getSetup();
  const [picked, setPicked] = useState<MatchSetup | null>(null);
  if (!setup) return <Navigate to="/home" replace />;
  if (review) return <ActiveMatch setup={setup} review />;
  if (!rakhtkan && !picked && (setup.mode === 'local_pvp' || setup.mode === 'local_ai')) {
    return (
      <CarSelect
        initial={setup.teams}
        twoPlayers={setup.mode === 'local_pvp'}
        opponent={setup.mode === 'local_ai' ? setup.teams?.[1] : undefined}
        onClose={() => navigate(setup.mode === 'local_pvp' ? '/play/local' : '/play/ai', { replace: true })}
        onConfirm={(teams) => {
          const selected = { ...setup, teams };
          matchSession.setSetup(selected);
          setPicked(selected);
        }}
      />
    );
  }
  return <ActiveMatch setup={picked ?? setup} />;
}

function ActiveMatch({ setup, review = false }: { setup: MatchSetup; review?: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const ballId = useLocalProfile().ballId;
  const [controller, setController] = useState<MatchDriver | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Phones: fullscreen + landscape for the match, released when leaving it.
  useEffect(() => {
    void enterMatchMode();
    return () => leaveMatchMode();
  }, []);

  useEffect(() => {
    let disposed = false;
    let created: MatchDriver | null = null;
    setError(null);
    createSim()
      .then(async (sim) => {
        if (disposed) return;
        if (setup.mode === 'online' && !setup.localBot) {
          let transport;
          if (import.meta.env.DEV && setup.localFriend) {
            const { localMatchTransport } = await import('../dev/localFriendsClient');
            transport = localMatchTransport(setup.matchId!);
          }
          const online = new OnlineMatchController(setup.matchId!, sim, transport);
          created = online;
          await online.join();
          if (disposed) return;
          online.signals.on('aborted', () => {
            toast(t('online.aborted'), 'error');
            navigate('/play/online', { replace: true });
          });
          setController(online);
          return;
        }
        created = buildController(setup, sim, review);
        if (setup.localBot) beginLocalRanked(setup.matchId!, setup.arena!);
        setController(created);
      })
      .catch((err: unknown) => {
        if (!disposed) setError(err instanceof Error ? err.message : 'error');
      });
    return () => {
      disposed = true;
      created?.dispose();
      setController(null);
    };
  }, [setup, attempt, navigate, t, review]);

  if (error)
    return (
      <div className="match match--center">
        <ErrorState
          title={t(setup.mode === 'online' ? 'online.joinFailed' : 'match.loadError')}
          body={setup.mode === 'online' ? error : undefined}
          onRetry={() => setAttempt((a) => a + 1)}
        />
        <Button variant="ghost" onClick={() => navigate('/home')}>
          {t('result.home')}
        </Button>
      </div>
    );
  if (!controller)
    return (
      <div className="match match--center">
        <Spinner label={t('common.loading')} />
      </div>
    );
  return (
    <WorldProvider world={controller.world}>
      <MatchView key={controller.current.matchId} controller={controller} setup={setup} ballId={ballId} review={review} />
    </WorldProvider>
  );
}

function MatchView({ controller, setup, ballId, review }: { controller: MatchDriver; setup: MatchSetup; ballId: string; review: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // HUD reads the ECS world traits written by the controller.
  const state = useTrait(controller.world, MatchTrait)?.state ?? controller.current;
  const hud = useTrait(controller.world, HudTrait) ?? {
    thinkingSide: null,
    turnEndsAt: null,
    paused: false,
    canAim: false,
    reconnecting: false,
  };
  const bannerSerial = useRef(0);
  const [banner, setBanner] = useState<{
    id: number;
    text: string;
    kind: 'goal' | 'info' | 'reconnect';
    duration: number;
  } | null>(() => ({
    id: 0,
    text: t('match.goalsToWin', { n: formatNumber(controller.current.goalsToWin) }),
    kind: 'info',
    duration: 1800,
  }));
  const showBanner = useCallback((text: string, duration = 1800, kind: 'goal' | 'info' | 'reconnect' = 'info') => {
    setBanner({ id: ++bannerSerial.current, text, kind, duration });
  }, []);
  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(
      () => setBanner((current) => (current === banner ? null : current)),
      banner.duration,
    );
    return () => window.clearTimeout(timer);
  }, [banner]);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [voiceMenu, setVoiceMenu] = useState<string | null>(null);
  const voice = useVoice(voiceChat);
  const voiceOn = useSettings().voiceChat;
  const onlineMatchId = controller instanceof OnlineMatchController && !setup.localFriend ? controller.matchId : null;
  const recorded = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // Window shake: the scene asks, the page around the board moves.
  const screenShake = useCallback((strength: number) => {
    const el = rootRef.current;
    if (!el || typeof el.animate !== 'function') return;
    const a = 3 + strength * 9;
    el.animate(
      [
        { transform: 'translate(0, 0)' },
        { transform: `translate(${-a}px, ${a * 0.6}px) rotate(-0.35deg)` },
        { transform: `translate(${a * 0.8}px, ${-a * 0.5}px) rotate(0.3deg)` },
        { transform: `translate(${-a * 0.5}px, ${a * 0.3}px)` },
        { transform: 'translate(0, 0)' },
      ],
      { duration: 240 + strength * 220, easing: 'ease-out' },
    );
  }, []);

  const nameOf = useCallback((side: Side) => controller.playerOf(side).displayName, [controller]);

  const finish = useCallback(
    (final: MatchState) => {
      if (recorded.current) return;
      recorded.current = true;
      if (review) return;
      const result = final.result!;
      let localRewards;
      const mySide: Side = controller instanceof OnlineMatchController ? controller.side : 'L';
      if (controller instanceof OnlineMatchController && !setup.localFriend) {
        // Server-recorded: rewards come from the server, never computed here.
        // A connection lost during the match must not leave the old XP on screen.
        void refreshProfile().catch(() => connect());
      } else if (setup.localFriend) {
        // Development invitations are unranked and never touch the server account.
      } else if (setup.localBot) {
        localRewards = settleLocalRanked(final, controller.statistics);
      } else if (setup.mode === 'tutorial') {
        profileStore.set({ tutorialDone: true });
      } else {
        // Local results: practice record only, never online rewards (PRODUCT_SPEC §4).
        const won = result.winner === 'L';
        recordLocalMatch({
          id: final.matchId,
          playerName: final.players[0].displayName,
          playerAvatarId: profileStore.get().avatarId,
          opponentAvatarId: setup.opponentAvatarId ?? (final.players[1].isBot ? 'bot' : undefined),
          teamId: final.players[0].teamId,
          opponentTeamId: final.players[1].teamId,
          playerSide: 'L',
          statistics: controller.statistics,
          endedAt: Date.now(),
          mode: final.mode,
          opponentName: final.players[1].displayName,
          opponentIsBot: final.players[1].isBot,
          aiProfile: setup.aiProfileId ?? null,
          scoreFor: final.score.L,
          scoreAgainst: final.score.R,
          won: setup.mode === 'local_pvp' ? result.winner === 'L' : won,
          reason: result.reason,
        });
      }
      if (!controller.online && !setup.localBot) localRewards = settleLocalPractice(final);
      matchSession.setOutcome({
        setup,
        statistics: controller.statistics,
        state: final,
        side: mySide,
        rewards: controller instanceof OnlineMatchController ? controller.finalRewards : localRewards,
      });
      window.setTimeout(
        () => navigate(setup.mode === 'tutorial' ? '/home' : '/result', { replace: true }),
        END_DELAY_MS,
      );
    },
    [navigate, setup, controller, review],
  );

  useEffect(() => {
    const offEvents = controller.bus.on('events', (events: MatchEvent[]) => {
      for (const e of events) {
        if (e.type === 'goal') showBanner(e.ownGoal ? t('match.ownGoal') : t('match.goal'), 1500, 'goal');
        if (e.type === 'sudden_death') showBanner(t('match.suddenDeath'), 1800);
        if (e.type === 'timeout') showBanner(t('match.timeout'));
      }
    });
    const offEnded = controller.bus.on('ended', finish);
    const offRejected = controller.bus.on('rejected', (reason) => {
      if (reason === 'not_your_disc') showBanner(t('match.notYourDisc'), 1400);
    });
    controller.start();
    return () => {
      offEvents();
      offEnded();
      offRejected();
    };
  }, [controller, finish, showBanner, t]);

  useEffect(() => {
    if (hud.reconnecting) showBanner(t('match.reconnecting'), 2200, 'reconnect');
    else setBanner((current) => (current?.kind === 'reconnect' ? null : current));
  }, [hud.reconnecting, showBanner, t]);

  useEffect(() => {
    if (!onlineMatchId) return;
    if (voiceOn) void voiceChat.start(onlineMatchId);
    else void voiceChat.stop();
  }, [onlineMatchId, voiceOn]);

  useEffect(() => {
    if (!voice.audioBlocked) return;
    const resume = () => void voiceChat.resumeAudio();
    window.addEventListener('pointerdown', resume, { once: true });
    return () => window.removeEventListener('pointerdown', resume);
  }, [voice.audioBlocked]);

  useEffect(() => {
    if (!onlineMatchId) return;
    const off = voiceChat.onNotice((notice) => {
      if (notice === 'removed') showBanner(t('voice.removed'));
      if (notice === 'mutedByServer') showBanner(t('voice.mutedByServer'));
      if (notice === 'micDenied') showBanner(t('voice.micDenied'));
      if (notice === 'reportSent') showBanner(t('voice.reportSent'));
      if (notice === 'reportFailed') showBanner(t('voice.reportFailed'));
    });
    return () => {
      off();
      void voiceChat.stop();
    };
  }, [onlineMatchId, t, showBanner]);

  // Read-only inspection hook for end-to-end tests; never present in production builds.
  useEffect(() => {
    if (import.meta.env.PROD && import.meta.env.VITE_E2E_HOOKS !== '1') return;
    const w = window as unknown as Record<string, unknown>;
    w.__fkMatch = {
      state: () => controller.current,
      canAim: () => controller.canAim(),
      voice: () => voiceChat.getSnapshot(),
    };
    return () => {
      delete w.__fkMatch;
    };
  }, [controller]);

  // Pause when the tab is hidden.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        controller.pause();
        setPauseOpen(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [controller]);

  const openPause = () => {
    controller.pause();
    setPauseOpen(true);
  };
  const closePause = () => {
    setPauseOpen(false);
    controller.resume();
  };

  const turnSide = state.turn.side;
  const humanTurn = controller.isHuman(turnSide);
  const tutorial = setup.mode === 'tutorial';
  const [aimStep, setAimStep] = useState<1 | 2 | 3>(1);
  const [tutorialShot, setTutorialShot] = useState(false);
  useEffect(() => {
    if (tutorial && humanTurn && state.phase === 'SIMULATING') setTutorialShot(true);
  }, [tutorial, humanTurn, state.phase]);
  const showGuide = tutorial && !tutorialShot && humanTurn && state.phase === 'AWAIT_SHOT' && !pauseOpen;
  const skipTutorial = () => {
    const profile = profileStore.get();
    profileStore.set({ tutorialDone: true });
    navigate(profile.welcomed ? '/home' : '/welcome', { replace: true });
  };
  const turnStatus =
    humanTurn && setup.mode !== 'local_pvp' ? t('match.yourTurn') : t('match.turnOf', { name: nameOf(turnSide) });
  const [turnNotice, setTurnNotice] = useState('');
  const announcedTurn = useRef<number | null>(null);
  useEffect(() => {
    if (state.phase !== 'AWAIT_SHOT' || hud.reconnecting || banner) {
      setTurnNotice('');
      return;
    }
    if (announcedTurn.current === state.turn.seq) return;
    announcedTurn.current = state.turn.seq;
    setTurnNotice(turnStatus);
    const timer = window.setTimeout(() => setTurnNotice(''), 1400);
    return () => window.clearTimeout(timer);
  }, [state.turn.seq, state.phase, turnStatus, banner, hud.reconnecting]);

  const playerSide = controller instanceof OnlineMatchController ? controller.side : 'L';
  const voiceReady = voice.status === 'ready';
  const menuPeer = voiceMenu ? voice.peers.find((p) => p.id === voiceMenu) : undefined;
  const voiceProps = (player: PlayerInfo) => voiceFor(voice, player, setVoiceMenu);
  const localProfile = useLocalProfile();
  const formation = cosmetics.formations.find((entry) => entry.id === localProfile.formationId && ownsLocal('formations', entry.id))
    ?? cosmetics.formations[0]!;
  const turnMode = hud.reconnecting ? 'Reconnecting'
    : state.phase === 'ENDED' ? 'Full time'
    : pauseOpen || hud.paused ? 'Paused'
    : state.phase === 'SIMULATING' ? 'Shot in motion'
    : state.phase === 'AWAIT_SHOT' ? 'Turn' : 'Get ready';
  const showTurnOwner = !hud.reconnecting && state.phase !== 'ENDED';
  const showCountdown = turnMode === 'Turn' && hud.turnEndsAt !== null;
  const isMyTurn = turnMode === 'Turn' && humanTurn && setup.mode !== 'local_pvp';
  const panelFor = (side: Side, right = false) => {
    const player = controller.playerOf(side);
    return (
      <PlayerPanel player={player}
        mine={controller.isHuman(side) && (side === 'L' || !controller.isHuman('L'))}
        active={turnSide === side && state.phase !== 'ENDED'}
        avatarId={playerSide !== side ? setup.opponentAvatarId : undefined}
        right={right} arena={setup.mode === 'online'} {...voiceProps(player)} />
    );
  };
  // The Three.js camera views the left-side physics team on the right in its default orientation.
  const visualLeft: Side = playerSide === 'R' ? 'L' : 'R';
  const visualRight: Side = visualLeft === 'L' ? 'R' : 'L';
  const mic = voiceReady && <MicButton mic={voice.mic} speaking={voice.me?.speaking ?? false}
    onToggle={() => void voiceChat.toggleMic()} />;

  return (
    <div className={rakhtkan ? 'match' : 'match match--rendered'} ref={rootRef}>
      {rakhtkan ? (
        <div className={`hud ${voiceReady ? 'hud--voice' : ''}`} dir="ltr">
          <div className="hud__shell">
            <div className="hud__board">
              {panelFor('L')}
              <div className="hud__center">
                <div className="hud__score" aria-live="polite">
                  <span>{formatNumber(state.score.L)}</span>
                  <span className="hud__dash">:</span>
                  <span>{formatNumber(state.score.R)}</span>
                </div>
                <TurnTimer endsAt={hud.turnEndsAt} paused={hud.paused} />
              </div>
              {panelFor('R', true)}
            </div>
          </div>
          <div className="hud__actions">
            {mic}
            <IconButton label={t('match.pause')} onClick={openPause} className="hud__pause"><IconPause /></IconButton>
          </div>
        </div>
      ) : (
        <header className="match-live-hud" lang="en" dir="ltr" aria-label="Match scoreboard">
          {!controller.online && !tutorial && (
            <div className="match-live-hud__formation"><bdi>{`Formation: ${t(`formations.${formation.id}`, { lng: 'en' })}`}</bdi></div>
          )}
          <div className="match-live-hud__board">
            <div className="match-live-hud__scoreline">
              <img src={assetUrl('redesign/match/score.webp')} alt="" draggable={false} />
              {panelFor(visualLeft)}
              <div className="match-live-hud__score" aria-live="polite">
                <span>{state.score[visualLeft]}</span><span>–</span><span>{state.score[visualRight]}</span>
              </div>
              {panelFor(visualRight, true)}
            </div>
            <div className="match-live-hud__turn" data-team={showTurnOwner ? (turnSide === visualLeft ? 'red' : 'blue') : undefined}>
              <span className="match-live-hud__turn-owner" role="status">
                {showTurnOwner && <bdi>{nameOf(turnSide)}</bdi>}
                <span>{isMyTurn ? 'Your turn' : turnMode}</span>
              </span>
              {showCountdown && (
                <span className="match-live-hud__countdown">
                  <span>Time left</span><TurnTimer endsAt={hud.turnEndsAt} paused={false} english />
                </span>
              )}
            </div>
          </div>
          <div className="match-live-hud__actions">
            {mic}
            <button type="button" className="match-live-hud__pause" aria-label="Pause" onClick={openPause}>
              <img src={assetUrl('redesign/match/pause.webp')} alt="" draggable={false} />
            </button>
          </div>
        </header>
      )}
      {voiceReady && voice.audioBlocked && <AudioUnlock onUnlock={() => void voiceChat.resumeAudio()} />}
      <div className="match__board">
        {rakhtkan && turnNotice && !banner && !showGuide && (
          <div key={`${state.turn.seq}-${turnNotice}`} className="match-turn-notice" role="status">
            <bdi>{turnNotice}</bdi>
          </div>
        )}
        <GameHost
          init={{
            controller,
            ballId,
            bottomSide: playerSide,
            theme: themeOf(setup.arena),
            daylightPreview: review,
            onScreenShake: screenShake,
            onAimStep: tutorial ? setAimStep : undefined,
            onInvalidPress: (reason) =>
              showBanner(t(reason === 'not_your_disc' ? 'match.notYourDisc' : 'match.notYourTurn'), 1400),
          }}
        />
        <GoalFeedback controller={controller} playerSide={playerSide} rendered={!rakhtkan} />
        {banner && banner.kind !== 'goal' && (
          <div
            key={banner.id}
            className="match-banner match-banner--info match-banner--timed"
            role="status"
            style={{ animationDuration: banner.duration + 'ms' }}
          >
            {banner.text}
          </div>
        )}
        {showGuide && (
          <aside className="match-tutorial" aria-label={t('tutorial.title')}>
            <span aria-live="polite">{t(`tutorial.step${aimStep}`)}</span>
            <Button size="sm" variant="ghost" onClick={skipTutorial}>
              {t('tutorial.skip')}
            </Button>
          </aside>
        )}
      </div>
      <Dialog
        open={pauseOpen}
        title={controller.online ? t('match.menu') : t('match.paused')}
        onClose={closePause}
        actions={
          <>
            <Button variant="danger" onClick={() => setConfirmLeave(true)}>
              {t('match.forfeit')}
            </Button>
            <Button onClick={closePause}>{controller.online ? t('match.backToMatch') : t('match.resume')}</Button>
          </>
        }
      >
        {controller.online && <p className="muted">{t('match.onlineNoPause')}</p>}
        <PauseQuickSettings />
      </Dialog>
      {menuPeer && (
        <VoicePeerDialog
          open
          peer={menuPeer}
          name={state.players.find((p) => p.id === menuPeer.id)?.displayName ?? menuPeer.name}
          reported={voice.reported.includes(menuPeer.id)}
          onClose={() => setVoiceMenu(null)}
          onSilence={(on) => voiceChat.silence(menuPeer.id, on)}
          onReport={(reason) => voiceChat.report(menuPeer.id, reason)}
        />
      )}
      <ConfirmDialog
        open={confirmLeave}
        danger
        title={t('match.forfeitTitle')}
        body={t('match.forfeitBody')}
        confirmLabel={t('match.forfeit')}
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false);
          setPauseOpen(false);
          if (setup.mode === 'tutorial') {
            profileStore.set({ tutorialDone: true });
            navigate('/home', { replace: true });
            return;
          }
          controller.forfeit(
            controller instanceof OnlineMatchController ? controller.side : setup.mode === 'local_pvp' ? turnSide : 'L',
          );
        }}
      />
    </div>
  );
}

function voiceFor(
  voice: VoiceState,
  player: PlayerInfo,
  openMenu: (id: string) => void,
): { voice?: VoicePeer | null; onVoiceMenu?: () => void } {
  if (voice.status !== 'ready') return {};
  if (voice.me?.id === player.id) return { voice: voice.me };
  const peer = voice.peers.find((p) => p.id === player.id) ?? null;
  return peer ? { voice: peer, onVoiceMenu: () => openMenu(peer.id) } : {};
}

function PauseQuickSettings() {
  const { t } = useTranslation();
  const [s, setS] = useState(settingsStore.get());
  useEffect(() => settingsStore.subscribe(() => setS(settingsStore.get())), []);
  return (
    <div className="stack">
      <Toggle label={t('settings.mute')} checked={s.muted} onChange={(muted) => settingsStore.set({ muted })} />
      <Toggle
        label={t('settings.aimGuide')}
        checked={s.aimGuide}
        onChange={(aimGuide) => settingsStore.set({ aimGuide })}
      />
    </div>
  );
}

function PlayerPanel({
  player,
  mine,
  active,
  right,
  avatarId,
  arena,
  voice,
  onVoiceMenu,
}: {
  voice?: VoicePeer | null;
  onVoiceMenu?: () => void;
  player: PlayerInfo;
  mine?: boolean;
  active: boolean;
  right?: boolean;
  avatarId?: string;
  /** Arena opponents all show their level, automated or not. */
  arena?: boolean;
}) {
  const { t } = useTranslation();
  const profileAvatar = useLocalProfile().avatarId;
  const avatar = (
    <Avatar
      id={avatarId ?? (player.isBot ? 'bot' : mine || player.id === 'local' ? profileAvatar : 'avatar_owl')}
      size={44}
    />
  );
  return (
    <div className={`hud-player ${right ? 'hud-player--right' : ''} ${active ? 'is-active' : ''}`}>
      <div className={`hud-player__avatar ${voice?.speaking && !voice.silenced ? 'is-speaking' : ''}`}>
        {onVoiceMenu ? (
          <button
            type="button"
            className="hud-player__voice"
            aria-label={t('voice.options', { name: player.displayName })}
            aria-haspopup="dialog"
            onClick={onVoiceMenu}
            data-testid="voice-peer"
          >
            {avatar}
          </button>
        ) : (
          avatar
        )}
        <VoiceBadge peer={voice ?? null} />
      </div>
      <div className="hud-player__info">
        <bdi className="hud-player__name">{player.displayName}</bdi>
        {(!player.isBot || arena) && (
          <span className="hud-player__meta">{t('common.level', { level: formatNumber(player.level) })}</span>
        )}
      </div>
    </div>
  );
}

function TurnTimer({ endsAt, paused, english = false }: { endsAt: number | null; paused: boolean; english?: boolean }) {
  const { t, i18n } = useTranslation();
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (endsAt === null || paused) return;
    setNow(performance.now());
    const id = window.setInterval(() => setNow(performance.now()), 150);
    return () => window.clearInterval(id);
  }, [endsAt, paused]);

  const seconds = endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now) / 1000));
  const digits = new Intl.NumberFormat(english ? 'en' : i18n.language, { minimumIntegerDigits: 2, useGrouping: false });
  const time = seconds === null ? '—:—' : digits.format(Math.floor(seconds / 60)) + ':' + digits.format(seconds % 60);
  return (
    <div
      className={`hud__timer ${seconds !== null && seconds <= 5 ? 'is-urgent' : ''}`}
      role="timer"
      aria-label={english ? 'Turn timer' : t('match.turnTimer')}
    >
      <ArcadeIcon name="clock" />
      {paused ? <span>{english ? 'Paused' : t('match.paused')}</span> : <bdi dir="ltr">{time}</bdi>}
    </div>
  );
}
