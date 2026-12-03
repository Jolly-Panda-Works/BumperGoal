import { assetUrl } from '../game/art';

export function LevelStar({ value }: { value: string }) {
  return (
    <>
      <img className="level-star__art" src={assetUrl('arcade/utility/star.webp')} alt="" draggable={false} />
      <b>{value}</b>
    </>
  );
}
