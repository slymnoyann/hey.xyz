/**
 * Features that are built but not launched yet.
 *
 * A feature switched off here keeps all its code. Only its entry points are
 * hidden: the navigation link, the buttons that open it, its routes (they show
 * the 404 page) and any background work it does. Set the flag to `true` to
 * launch it.
 */

/**
 * Direct messages (`src/components/Messages`). While off:
 * - Messages is left out of the rail, the mobile tab bar and the drawer.
 * - Profiles show no Message button.
 * - `/messages` and `/messages/:address` render the 404 page.
 * - The inbox is not polled in the background, so no badge appears.
 */
export const MESSAGES_ENABLED = false;
