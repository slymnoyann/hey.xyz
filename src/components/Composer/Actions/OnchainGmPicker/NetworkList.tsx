import type { KeyboardEvent } from "react";
import { useMemo, useState } from "react";
import Image from "@/components/Shared/UI/Image";
import Input from "@/components/Shared/UI/Input";
import {
  getOnchainGmCardNetworks,
  type OnchainGmNetwork
} from "@/data/onchainGm";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";

interface NetworkListProps {
  onSelect: (network: OnchainGmNetwork) => void;
}

const NetworkList = ({ onSelect }: NetworkListProps) => {
  const { t } = useLocale();
  const [search, setSearch] = useState("");

  const networks = useMemo(() => getOnchainGmCardNetworks(), []);

  const filteredNetworks = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return networks;
    }

    return networks.filter(
      (network) =>
        network.name.toLowerCase().includes(query) ||
        network.id.toLowerCase().includes(query) ||
        network.mainnetName.toLowerCase().includes(query) ||
        network.keywords.some((keyword) =>
          keyword.toLowerCase().includes(query)
        )
    );
  }, [networks, search]);

  const handleNetworkKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    network: OnchainGmNetwork
  ) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    onSelect(network);
  };

  return (
    <div className="flex flex-col">
      <div className="shrink-0 px-5 pt-5">
        <Input
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("home.composer.onchainGm.search")}
          type="search"
          value={search}
        />
      </div>
      <div className="mt-4 max-h-64 min-h-0 overflow-y-auto px-2 pb-2">
        {filteredNetworks.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-text-secondary">
            {t("home.composer.onchainGm.empty")}
          </p>
        ) : (
          <ul className="list-none divide-y divide-border-default">
            {filteredNetworks.map((network) => (
              <li key={network.id}>
                <button
                  aria-label={network.name}
                  className={cn(
                    "flex w-full items-center gap-3 px-3 py-3 text-left",
                    "transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
                  )}
                  onClick={() => onSelect(network)}
                  onKeyDown={(event) => handleNetworkKeyDown(event, network)}
                  type="button"
                >
                  <Image
                    alt=""
                    className="size-9 shrink-0 rounded-full bg-surface-inset object-cover"
                    height={36}
                    loading="eager"
                    src={network.logoUrl}
                    width={36}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-sm">
                      {network.name}
                    </span>
                    <span className="block truncate text-text-secondary text-xs">
                      {network.mainnetName}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default NetworkList;
