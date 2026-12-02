import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconBack } from './icons';
import { ArcadeIcon, type ArcadeIconName } from './ArcadeIcon';

/** A physical left back control alongside the localized page title. */
export function PageHeading({
  title,
  to = '/home',
  icon,
  replace = false,
}: {
  title: string;
  to?: string;
  icon?: ArcadeIconName;
  replace?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="page-heading">
      <Link className="icon-btn page-heading__back" to={to} replace={replace} aria-label={t('common.back')}>
        <IconBack size={28} />
      </Link>
      <h1>
        {icon && <ArcadeIcon name={icon} />}
        {title}
      </h1>
    </div>
  );
}
