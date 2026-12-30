import { useEffect, useState } from "react";
import {
  getMutedWordsRevision,
  subscribeMutedWordsRevision
} from "@/helpers/mutedWords/mutedWordsSnapshot";

export const useMutedWordsRevision = (): number => {
  const [revision, setRevision] = useState(getMutedWordsRevision);

  useEffect(
    () =>
      subscribeMutedWordsRevision(() => {
        setRevision(getMutedWordsRevision());
      }),
    []
  );

  return revision;
};
