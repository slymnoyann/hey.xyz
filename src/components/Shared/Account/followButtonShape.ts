/**
 * Follow / Following / Super follow keep their pill shape wherever they sit:
 * in a tight flex row they must not shrink below their label or wrap it onto
 * two lines (which turned the pill into a tall, squat blob). The text beside
 * them truncates instead.
 */
export const FOLLOW_BUTTON_SHAPE_CLASS = "shrink-0 whitespace-nowrap";
