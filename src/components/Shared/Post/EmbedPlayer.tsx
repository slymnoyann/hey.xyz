import { PlayIcon } from "@heroicons/react/24/solid";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import cn from "@/helpers/cn";
import type { EmbedPlayer as EmbedPlayerModel } from "@/helpers/embedPlayer";
import { FOCUS_RING_ON_MEDIA_CLASS } from "@/helpers/interactionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";

interface EmbedPlayerProps {
  className?: string;
  player: EmbedPlayerModel;
}

const frameClassName = (player: EmbedPlayerModel): string => {
  if (player.height) {
    return "w-full";
  }

  if (player.ratio === "tall") {
    return "aspect-[9/16] max-h-[32rem] w-full";
  }

  if (player.ratio === "square") {
    return "aspect-[1/1] w-full";
  }

  return "aspect-[16/9] w-full";
};

const playerDocumentStarted = (frame: HTMLIFrameElement): boolean => {
  try {
    const href = frame.contentWindow?.location.href ?? "";
    return href !== "" && href !== "about:blank";
  } catch {
    return true;
  }
};

const EmbedPlayer = ({ className, player }: EmbedPlayerProps) => {
  const { t } = useLocale();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const frameStyle = player.height ? { height: player.height } : undefined;
  const [hasPlayer, setHasPlayer] = useState(false);

  useEffect(() => {
    setHasPlayer(false);
  }, [player.playerUri]);

  useEffect(() => {
    let origin: string;

    try {
      origin = new URL(player.playerUri).origin;
    } catch {
      return;
    }

    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = origin;
    link.crossOrigin = "anonymous";
    document.head.append(link);

    return () => {
      link.remove();
    };
  }, [player.playerUri]);

  const handleFrameLoad = () => {
    const frame = frameRef.current;

    if (frame && playerDocumentStarted(frame)) {
      setHasPlayer(true);
    }
  };

  const handleOpen = (event: MouseEvent<HTMLAnchorElement>) => {
    stopEventPropagation(event);
    const frame = frameRef.current;

    if (frame && playerDocumentStarted(frame)) {
      event.preventDefault();
      setHasPlayer(true);
    }
  };

  return (
    <div
      className={cn(
        "relative mt-3 overflow-hidden rounded-card bg-black",
        frameClassName(player),
        className
      )}
      onClick={stopEventPropagation}
      style={frameStyle}
    >
      {player.posterUri ? (
        <img
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          src={player.posterUri}
        />
      ) : null}
      {player.kind === "gif" ? (
        player.sources ? (
          <video
            aria-label={player.label}
            autoPlay
            className="absolute inset-0 h-full w-full object-contain"
            loop
            muted
            playsInline
          >
            {player.sources.map((source) => (
              <source key={source.src} src={source.src} type={source.type} />
            ))}
          </video>
        ) : (
          <img
            alt={player.label} // alt-ok: the poster is the embed's only label
            className="absolute inset-0 h-full w-full object-contain"
            src={player.playerUri}
          />
        )
      ) : (
        <iframe
          // `fullscreen` in `allow` is the permission; `allowFullScreen` beside
          // it is ignored and only logged a console warning per embed.
          allow="accelerometer; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture"
          className={cn(
            "absolute inset-0 h-full w-full border-0",
            hasPlayer ? null : "pointer-events-none"
          )}
          onLoad={handleFrameLoad}
          ref={frameRef}
          referrerPolicy="strict-origin-when-cross-origin"
          src={player.playerUri}
          title={player.label}
        />
      )}
      {player.posterUri && !hasPlayer ? (
        <a
          aria-label={t("shared.video.play")}
          className="absolute inset-0 z-local flex items-center justify-center"
          href={player.openUri ?? player.playerUri}
          onClick={handleOpen}
          rel="ugc nofollow noopener noreferrer"
          target="_blank"
        >
          <span
            className={cn(
              "flex size-14 items-center justify-center rounded-full bg-black/50 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22)] backdrop-blur-md md:size-16",
              FOCUS_RING_ON_MEDIA_CLASS
            )}
          >
            <PlayIcon
              aria-hidden
              className="ml-0.5 size-icon-2xl md:size-icon-3xl"
            />
          </span>
        </a>
      ) : null}
    </div>
  );
};

export default EmbedPlayer;
