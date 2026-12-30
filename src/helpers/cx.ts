import { type ClassValue, clsx } from "clsx";

/** Lightweight class joiner for shell/layout paths — avoids tailwind-merge on the cold path. */
const cx = (...inputs: ClassValue[]) => clsx(inputs);

export default cx;
