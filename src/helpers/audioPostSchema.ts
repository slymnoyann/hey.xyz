import { z } from "zod";
import type { TranslationKey } from "@/i18n/createTranslator";

type Translate = (key: TranslationKey) => string;

export const createAudioPostSchema = (t: Translate) =>
  z.object({
    artist: z
      .string()
      .trim()
      .min(1, { message: t("shared.audio.validation.invalidArtist") }),
    cover: z
      .string()
      .trim()
      .min(1, { message: t("shared.audio.validation.invalidCover") }),
    title: z
      .string()
      .trim()
      .min(1, { message: t("shared.audio.validation.invalidTitle") })
  });
