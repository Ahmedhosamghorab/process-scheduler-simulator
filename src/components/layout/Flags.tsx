import ukFlag from 'flag-icons/flags/4x3/gb.svg';
import egFlag from 'flag-icons/flags/4x3/eg.svg';
import saFlag from 'flag-icons/flags/4x3/sa.svg';
import type { Flag } from '../../i18n/context';

/** Official flag artwork from the flag-icons package (MIT), bundled with the app. */
const SRC: Record<Flag, string> = { uk: ukFlag, eg: egFlag, sa: saFlag };

export function FlagIcon({ flag, className = '' }: { flag: Flag; className?: string }) {
  return (
    <img
      src={SRC[flag]}
      alt=""
      width={24}
      height={18}
      draggable={false}
      className={`block h-[18px] w-6 rounded-[3px] object-cover ${className}`}
    />
  );
}

export default FlagIcon;
