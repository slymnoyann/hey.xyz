import type { Src } from "@livepeer/react";
import { useEffect, useState } from "react";
import { resolveLazyLivepeerSrc } from "@/helpers/lazyLivepeerSrc";

const useLazyLivepeerSrc = (input: string | undefined | null): Src[] | null => {
  const [src, setSrc] = useState<Src[] | null>(null);

  useEffect(() => {
    if (!input) {
      setSrc(null);
      return;
    }

    let cancelled = false;

    void resolveLazyLivepeerSrc(input).then((resolved) => {
      if (!cancelled) {
        setSrc(resolved);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [input]);

  return src;
};

export default useLazyLivepeerSrc;
