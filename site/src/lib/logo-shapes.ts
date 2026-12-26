// The shapes of logo 8, shared by the plain drawing and the particle version.

/** Left edge, top edge, width and height of the drawing. */
export const LOGO_BOX = { x: 0, y: 4, width: 58, height: 36 };

/** The E (☰, the trigram for heaven) and the J. */
export const LOGO_LETTERS =
  "M0 4h24v8H0zM0 18h24v8H0zM0 32h24v8H0zM34 4h24v22a14 14 0 0 1-28 0h8a6 6 0 0 0 12 0V12H34z";

/** Where the taegeuk sits in the J, and its size compared to TAEGEUK_RADIUS. */
export const LOGO_BALL = { x: 43, y: 21.5, scale: 0.42 };

export const TAEGEUK_RADIUS = 12;
/** The tilt of the flag's diagonal, in degrees. */
export const TAEGEUK_TILT = 33.69;
/** The red half. The blue half is the circle behind it. */
export const TAEGEUK_RED = "M-12 0A12 12 0 0 1 12 0A6 6 0 0 0 0 0A6 6 0 0 1-12 0Z";
