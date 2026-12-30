import { Localstorage } from "@/data/storage";
import { type BridgeContact, contactKey } from "@/helpers/bridge/contact";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

const PEOPLE_LIMIT = 8;

interface State {
  forget: (contact: BridgeContact) => void;
  /** Whom money was sent to over the bridge, the last one first. */
  people: BridgeContact[];
  remember: (contact: BridgeContact) => void;
}

/**
 * Offered to be picked again, never filled in on their own: a transfer goes to
 * the sender's own wallet unless someone says otherwise, every time.
 */
const { store: bridgePeopleStore, useStore: useBridgePeopleStore } =
  createPersistedTrackedStore<State>(
    (set) => ({
      forget: (contact) =>
        set(({ people }) => ({
          people: people.filter(
            (known) => contactKey(known) !== contactKey(contact)
          )
        })),
      people: [],
      remember: (contact) =>
        set(({ people }) => ({
          people: [
            contact,
            ...people.filter(
              (known) => contactKey(known) !== contactKey(contact)
            )
          ].slice(0, PEOPLE_LIMIT)
        }))
    }),
    { name: Localstorage.BridgePeopleStore }
  );

export { bridgePeopleStore, useBridgePeopleStore };
