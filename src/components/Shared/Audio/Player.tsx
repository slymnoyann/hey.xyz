import type { APITypes } from "plyr-react";
import Plyr from "plyr-react";
import "plyr-react/plyr.css";
import type { Ref } from "react";
import { memo } from "react";
import iconUrl from "./plyr.svg?url&no-inline";

interface PlayerProps {
  playerRef: Ref<APITypes>;
  src: string;
}

const Player = ({ playerRef, src }: PlayerProps) => {
  return (
    <Plyr
      options={{
        controls: ["progress", "current-time", "mute", "volume"],
        // The default sprite is on a CDN that the CSP blocks.
        iconUrl
      }}
      ref={playerRef}
      source={{ sources: [{ src }], type: "audio" }}
    />
  );
};

export default memo(Player);
