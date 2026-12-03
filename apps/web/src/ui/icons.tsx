import { assetUrl, currencyPackFile } from '../game/art';

interface IconProps {
  size?: number;
  className?: string;
}

/** Rendered art used across shared UI, including small action icons. */
function imageIcon(file: string, defaultSize = 22, baseClass = '') {
  const src = assetUrl(file);
  return function RenderedIcon({ size = defaultSize, className = '' }: IconProps) {
    return (
      <span
        className={`game-art-icon ${baseClass} ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <img src={src} width={size} height={size} alt="" draggable={false} />
      </span>
    );
  };
}

const arcade = (name: string, size?: number, className?: string) =>
  imageIcon(`arcade/icons/${name}.webp`, size, className);
const utility = (name: string, size?: number) => imageIcon(`arcade/utility/${name}.webp`, size);

export const IconHome = arcade('stadium');
export const IconShop = arcade('shop');
export const IconGarage = arcade('garage', 64, 'garage-icon');
export const IconShirt = arcade('helmet');
export const IconCar = arcade('car', 48);
export const IconTrophy = arcade('league');
export const IconUser = arcade('helmet');
export const IconGear = arcade('settings');
export const IconBack = utility('back');
export const IconEdit = utility('edit');
export const IconClose = utility('close');
export const IconPlay = arcade('lobby-play');
export const IconPause = arcade('pause');
export const IconCheck = utility('check');
export const IconPlus = utility('plus');
export const IconLock = utility('lock');
export const IconRobot = imageIcon('avatars/bot.webp');
export const IconUsers = utility('users');
export const IconGlobe = utility('globe');
export const IconHistory = arcade('clock');
export const IconGift = arcade('reward');
export const IconWallet = arcade('coins');
export const IconInfo = utility('info');
export const IconOffline = utility('offline');
export const IconSchool = arcade('practice');
export const IconMic = utility('mic');
export const IconMicOff = utility('mic-off');
export const IconSpeakerOff = utility('speaker-off');
export const IconSpeakerOn = utility('speaker-on');
export const IconBolt = utility('bolt');
export const IconCoin = imageIcon(currencyPackFile('coins', 1), 20);
export const IconGem = imageIcon(currencyPackFile('gems', 1), 20);
export const IconBall = arcade('ball');
export const IconFormation = arcade('target');
export const IconLocker = arcade('garage');
export const IconPacks = arcade('reward');
