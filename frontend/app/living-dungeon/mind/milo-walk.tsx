import { useId } from "react";
import styles from "./milo-walk.module.css";

/** The coat overlaps the trouser cutouts at both knees. Each boot can lift
 * independently without separating Milo's map, hands or pack from his torso. */
export function MiloWalk({ source }: { source: string }) {
  const id = useId();
  const paint = `${id}-paint`;
  return <svg viewBox="190 20 850 1210" aria-hidden="true" data-milo-gait>
    <defs>
      <image id={paint} href={source} width="1254" height="1254" data-character="milo" />
      <clipPath id={`${id}-near`}><path d="M365 927 L492 914 L562 920 L616 915 L674 882 L702 896 L690 920 L681 940 L684 960 L680 1043 L665 1254 H352 Z" /></clipPath>
      <clipPath id={`${id}-far`}><path d="M702 891 L745 878 L816 917 L860 927 L935 905 L1080 995 V1254 H665 L680 1043 L684 960 L681 940 L690 920 Z" /></clipPath>
      <clipPath id={`${id}-upper`}><path d="M0 0 H1254 V925 H927 L866 946 L819 950 L776 931 L718 912 L693 919 L666 940 L610 953 L549 950 L487 941 L428 949 H0 Z" /></clipPath>
    </defs>
    <g transform="translate(784 901)"><g className={styles.farLeg} data-milo-part="far-leg">
      <g transform="translate(-784 -901)" clipPath={`url(#${id}-far)`}><use href={`#${paint}`} /></g>
    </g></g>
    <g transform="translate(554 919)"><g className={styles.nearLeg} data-milo-part="near-leg">
      <g transform="translate(-554 -919)" clipPath={`url(#${id}-near)`}><use href={`#${paint}`} /></g>
    </g></g>
    <g className={styles.upper} data-milo-part="upper-body">
      <g clipPath={`url(#${id}-upper)`}><use href={`#${paint}`} /></g>
    </g>
  </svg>;
}
