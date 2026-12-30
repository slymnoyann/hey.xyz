/**
 * `React.lazy` for visible SSR. Every `lazy` imported from "react" under
 * `src/` is this one (`server/ssrLazyPlugin.mjs` rewrites the import), so no
 * call site changes.
 *
 * The problem it solves: the server renders a lazy component with its chunk
 * already resolved. In the browser the chunk may not have arrived when
 * hydration reaches it, so that Suspense boundary stays dehydrated; if a state
 * update reaches the boundary first, React gives up on the server HTML and
 * shows the fallback until the chunk lands — a visible change the server never
 * showed (a 20px translate-row placeholder, a stats row without its labels).
 *
 * So the server records every lazy component a render used, the record travels
 * with the SSR state, and the client loads exactly those modules before it
 * calls `hydrateRoot`. A loaded module is handed to React as a thenable that
 * resolves synchronously, so hydration never suspends on it. Without SSR the
 * component behaves exactly like `React.lazy`.
 *
 * Ids are `<file>#<n>`: the n-th `lazy()` call in that module. Module code runs
 * in the same order in the server and the client build, so the ids agree.
 */
import {
  type ComponentType,
  createElement,
  type LazyExoticComponent,
  lazy as reactLazy
} from "react";

type Loader = () => Promise<unknown>;

const loaders = new Map<string, Loader>();
let recorded: Set<string> | null = null;

export const beginServerLazyRecording = (): void => {
  recorded = new Set();
};

/**
 * Apollo re-renders the tree until its queries settle; the record is the union
 * of all passes, a superset of what the final markup used.
 */
export const endServerLazyRecording = (): string[] => {
  const ids = [...(recorded ?? [])].sort();
  recorded = null;

  return ids;
};

declare global {
  interface Window {
    /** Ids the server rendered that this bundle has no lazy for (a bug). */
    __heySsrLazyMissing?: string[];
  }
}

/**
 * Loads the modules behind these ids. A lazy's loader exists only once the
 * module that declares it has run, and many of them live inside other lazy
 * chunks (the post page's own lazies are declared in the post chunk), so this
 * loads in rounds until no further id becomes loadable. An id still without a
 * loader means the server and client builds disagree on a lazy call site; it
 * is recorded on `window` (the hydration check fails on it).
 */
export const preloadSsrLazy = async (ids: readonly string[]): Promise<void> => {
  const started = new Set<string>();

  for (;;) {
    const ready = ids.filter((id) => !started.has(id) && loaders.has(id));

    if (!ready.length) {
      break;
    }

    for (const id of ready) {
      started.add(id);
    }

    await Promise.all(
      ready.map((id) =>
        loaders
          .get(id)?.()
          .catch(() => null)
      )
    );
  }

  const missing = ids.filter((id) => !started.has(id));

  if (missing.length && typeof window !== "undefined") {
    window.__heySsrLazyMissing = missing;
  }
};

interface SyncThenable<T> {
  then: (resolve: (value: T) => void) => void;
}

export const createSsrLazy = (file: string) => {
  let count = 0;

  return <T extends ComponentType<any>>(
    factory: () => Promise<{ default: T }>
  ): LazyExoticComponent<T> => {
    const id = `${file}#${count}`;
    count += 1;
    let loaded: { default: T } | null = null;
    let pending: Promise<{ default: T }> | null = null;

    const load = (): Promise<{ default: T }> => {
      pending ??= factory().then(
        (module) => {
          loaded = module;
          return module;
        },
        (error: unknown) => {
          // A failed import may succeed later (React.lazy would cache it).
          pending = null;
          throw error;
        }
      );

      return pending;
    };

    loaders.set(id, load);

    const Lazy = reactLazy(() =>
      loaded
        ? ({
            // biome-ignore lint/suspicious/noThenProperty: React.lazy accepts a thenable; this one resolves synchronously on purpose
            then: (resolve) => resolve(loaded as { default: T })
          } satisfies SyncThenable<{ default: T }> as unknown as Promise<{
            default: T;
          }>)
        : load()
    );

    const Tracked = (props: Record<string, unknown>) => {
      recorded?.add(id);

      return createElement(Lazy as ComponentType<any>, props);
    };

    return Tracked as unknown as LazyExoticComponent<T>;
  };
};
