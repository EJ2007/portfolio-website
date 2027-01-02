import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import {
  MAPS,
  monthPlaces,
  outwards,
  roadTo,
  sharePoles,
  spotOnMap,
  type MapShape,
} from "@/lib/goals-map";
import { GoalFlags, type Flag } from "./goal-flags";
import styles from "./goals-map.module.css";

/** The same as in goals-track.module.css: phones and tall windows. */
const TALL = "(max-width: 699px), (max-aspect-ratio: 1/1)";

const at = (x: number, y: number) => ({
  left: `${(x * 100).toFixed(2)}%`,
  top: `${(y * 100).toFixed(2)}%`,
});

/** The sim's picture of the island, one for wide screens and one for tall ones. */
function Picture() {
  const common = { alt: "", quality: 90, loading: "eager" as const };
  const wide = getImageProps({
    ...common,
    ...MAPS.wide.picture,
    sizes: "max(100vw, 96rem)",
  }).props;
  const tall = getImageProps({
    ...common,
    ...MAPS.tall.picture,
    sizes: "max(100vw, 32rem)",
  }).props;
  return (
    <picture>
      <source media={TALL} srcSet={tall.srcSet} sizes={tall.sizes} />
      <img {...wide} alt="" fetchPriority="high" />
    </picture>
  );
}

type Props = {
  flags: Flag[];
  /** The word for a goal that is done. */
  doneLabel: string;
  /** Twelve short names. */
  months: string[];
  /** How far around the lap today is, once the browser knows the date. */
  car: number | null;
};

function Marks({
  shape,
  flags,
  doneLabel,
  months,
  car,
}: Props & { shape: MapShape }) {
  const poles = sharePoles(
    shape,
    flags.map((flag) => flag.place),
  );
  // The end of the year is the finish line, not the start again.
  const today = Math.min(car ?? 0, 0.999);
  const { picture } = MAPS[shape];
  return (
    <div className={styles.marks} data-shape={shape}>
      {car !== null && (
        <svg
          viewBox={`0 0 1000 ${(1000 * picture.height) / picture.width}`}
          className={styles.road}
          aria-hidden="true"
        >
          <path d={roadTo(shape, today)} />
        </svg>
      )}
      {monthPlaces(shape, poles).map((place, month) => {
        const [x, y] = outwards(shape, place);
        const style = {
          ...at(...spotOnMap(shape, place)),
          "--x": x.toFixed(2),
          "--y": y.toFixed(2),
        } as CSSProperties;
        return (
          <span
            key={month}
            className={styles.month}
            style={style}
            aria-hidden="true"
          >
            {months[month]}
          </span>
        );
      })}
      {car !== null && (
        <span
          className={styles.car}
          style={
            {
              ...at(...spotOnMap(shape, today)),
              "--x":
                shape === "wide" ? 0 : -Math.sign(outwards(shape, today)[0]),
              "--y": shape === "wide" ? 1 : 0,
            } as CSSProperties
          }
        >
          <Image src="/goals/car.jpg" alt="" width={64} height={64} />
        </span>
      )}
      {poles.map((pole) => (
        <GoalFlags
          key={pole.flags[0]}
          flags={flags}
          on={pole.flags}
          doneLabel={doneLabel}
          style={at(pole.x, pole.y)}
        />
      ))}
    </div>
  );
}

/**
 * Circuit Gilles Villeneuve from above, with a flag for each goal. It is a
 * picture with ordinary elements on top, so it shows without JavaScript. Only
 * one of the two sets of marks is ever visible, and CSS picks which.
 */
export function GoalsMap(props: Props) {
  return (
    <div className={styles.frame}>
      <div className={styles.picture}>
        <Picture />
        {(["wide", "tall"] as MapShape[]).map((shape) => (
          <Marks key={shape} shape={shape} {...props} />
        ))}
      </div>
    </div>
  );
}
