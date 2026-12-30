import { PauseIcon, PlayIcon } from "@heroicons/react/24/solid";
import type { APITypes } from "plyr-react";
import type { ChangeEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { createAudioPostSchema } from "@/helpers/audioPostSchema";
import cn from "@/helpers/cn";
import { FORM_CONTROL_FONT_CLASS } from "@/helpers/interactionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { usePostAudioStore } from "@/store/non-persisted/post/usePostAudioStore";
import CoverImage from "./CoverImage";
import Player from "./Player";

export { createAudioPostSchema };

interface AudioProps {
  artist?: string;
  isNew?: boolean;
  poster: string;
  src: string;
  title?: string;
}

const Audio = ({ artist, isNew = false, poster, src, title }: AudioProps) => {
  const { t } = useLocale();
  const { audioPost, setAudioPost } = usePostAudioStore();
  const [newPreviewUri, setNewPreviewUri] = useState<null | string>(null);
  const [playing, setPlaying] = useState(false);
  const playerRef = useRef<APITypes>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    return () => {
      if (newPreviewUri?.startsWith("blob:")) {
        URL.revokeObjectURL(newPreviewUri);
      }
    };
  }, [newPreviewUri]);

  const handlePlayPause = () => {
    if (!playerRef.current) {
      return;
    }

    const player = playerRef.current.plyr;
    if (player.paused && !playing) {
      setPlaying(true);
      player.play();
    } else {
      setPlaying(false);
      player.pause();
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setAudioPost({
      ...audioPost,
      [event.target.name]: event.target.value
    });
  };

  return (
    <div
      className="overflow-hidden rounded-control border border-border-default bg-black p-0"
      onClick={stopEventPropagation}
      style={{ backgroundImage: `url(${isNew ? newPreviewUri : poster})` }}
    >
      <div className="flex flex-wrap p-5 backdrop-blur-2xl backdrop-brightness-50 md:flex-nowrap md:space-x-2 md:p-0">
        <CoverImage
          cover={isNew ? (newPreviewUri as string) : poster}
          imageRef={imageRef}
          isNew={isNew}
          setCover={(previewUri, cover, mimeType) => {
            setNewPreviewUri(previewUri);
            setAudioPost({ ...audioPost, cover, mimeType });
          }}
        />
        <div className="flex w-full flex-col justify-between truncate py-1 md:px-2">
          <div className="mt-3 flex justify-between md:mt-7">
            <div className="flex w-full items-center space-x-2.5 truncate">
              <button
                aria-label={
                  playing && !playerRef.current?.plyr.paused
                    ? t("shared.audio.pause")
                    : t("shared.audio.play")
                }
                onClick={handlePlayPause}
                type="button"
              >
                {playing && !playerRef.current?.plyr.paused ? (
                  <PauseIcon className="size-icon-hero text-white transition-colors duration-150 ease-standard hover:text-white" />
                ) : (
                  <PlayIcon className="size-icon-hero text-white transition-colors duration-150 ease-standard hover:text-white" />
                )}
              </button>
              <div className="w-full truncate pr-3">
                {isNew ? (
                  <div className="flex w-full flex-col space-y-1">
                    <input
                      autoComplete="off"
                      className="border-none bg-transparent p-0 text-lg text-white placeholder:text-white focus:ring-0"
                      name="title"
                      onChange={handleChange}
                      placeholder={t("shared.audio.addTitle")}
                      value={audioPost.title}
                    />
                    <input
                      autoComplete="off"
                      className={cn(
                        "border-none bg-transparent p-0 text-white/70 placeholder:text-white/70 focus:ring-0",
                        FORM_CONTROL_FONT_CLASS
                      )}
                      name="artist"
                      onChange={handleChange}
                      placeholder={t("shared.audio.addArtist")}
                      value={audioPost.artist}
                    />
                  </div>
                ) : (
                  <>
                    <h5 className="truncate text-lg text-white">{title}</h5>
                    <h6 className="truncate text-white/70">{artist}</h6>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="md:pb-3">
            <Player playerRef={playerRef} src={src} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Audio;
