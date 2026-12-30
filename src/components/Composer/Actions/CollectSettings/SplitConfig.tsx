import {
  ArrowsRightLeftIcon,
  ChartPieIcon,
  PlusIcon,
  XCircleIcon
} from "@heroicons/react/24/outline";
import { motion } from "motion/react";
import { useState } from "react";
import { isAddress } from "viem";
import SearchAccounts from "@/components/Shared/Account/SearchAccounts";
import ToggleWithHelper from "@/components/Shared/ToggleWithHelper";
import Button from "@/components/Shared/UI/Button";
import Input from "@/components/Shared/UI/Input";
import { H6 } from "@/components/Shared/UI/Typography";
import { ADDRESS_PLACEHOLDER } from "@/data/constants";
import splitNumber from "@/helpers/splitNumber";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useCollectActionStore } from "@/store/non-persisted/post/useCollectActionStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { CollectActionType } from "@/types/hey";
import { EXPANSION_EASE } from "@/variants";

interface SplitConfigProps {
  isRecipientsDuplicated: boolean;
  setCollectType: (data: CollectActionType) => void;
}

const hasInvalidRecipientAddress = (address: string) =>
  address.length > 0 && !isAddress(address);

const SplitConfig = ({
  isRecipientsDuplicated,
  setCollectType
}: SplitConfigProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { collectAction } = useCollectActionStore((state) => state);

  const currentAddress = currentAccount?.address || "";
  const recipients = collectAction.payToCollect?.recipients || [];
  const [isToggleOn, setIsToggleOn] = useState(
    recipients.length > 1 ||
      (recipients.length === 1 && recipients[0].address !== currentAddress)
  );
  const splitTotal = recipients.reduce((acc, curr) => acc + curr.percent, 0);

  const handleSplitEvenly = () => {
    const equalSplits = splitNumber(100, recipients.length);
    const splits = recipients.map((recipient, i) => {
      return {
        address: recipient.address,
        percent: equalSplits[i]
      };
    });
    if (!collectAction.payToCollect) return;
    setCollectType({
      payToCollect: {
        ...collectAction.payToCollect,
        recipients: [...splits]
      }
    });
  };

  const onChangeRecipientOrPercent = (
    index: number,
    value: string,
    type: "address" | "percent"
  ) => {
    const getRecipients = (value: string) => {
      return recipients.map((recipient, i) => {
        if (i === index) {
          return {
            ...recipient,
            [type]: type === "address" ? value : Number.parseInt(value, 10)
          };
        }
        return recipient;
      });
    };

    if (!collectAction.payToCollect) return;
    setCollectType({
      payToCollect: {
        ...collectAction.payToCollect,
        recipients: getRecipients(value)
      }
    });
  };

  const updateRecipient = (index: number, value: string) => {
    onChangeRecipientOrPercent(index, value, "address");
  };

  const handleRemoveRecipient = (index: number) => {
    const updatedRecipients = recipients.filter((_, i) => i !== index);
    if (updatedRecipients.length) {
      if (!collectAction.payToCollect) return;
      setCollectType({
        payToCollect: {
          ...collectAction.payToCollect,
          recipients: updatedRecipients
        }
      });
    } else {
      if (!collectAction.payToCollect) return;
      setCollectType({
        payToCollect: {
          ...collectAction.payToCollect,
          recipients: [{ address: currentAddress, percent: 100 }]
        }
      });
      setIsToggleOn(false);
    }
  };

  const toggleSplit = () => {
    if (!collectAction.payToCollect) return;
    setCollectType({
      payToCollect: {
        ...collectAction.payToCollect,
        recipients: [{ address: currentAddress, percent: 100 }]
      }
    });
    setIsToggleOn(!isToggleOn);
  };

  return (
    <div className="mt-5">
      <ToggleWithHelper
        description={t("home.composer.collect.splitDescription")}
        heading={t("home.composer.collect.splitHeading")}
        icon={<ChartPieIcon className="size-icon-lg" />}
        on={isToggleOn}
        setOn={toggleSplit}
      />
      {isToggleOn ? (
        <motion.div
          animate="visible"
          className="mt-4 ml-8 space-y-3"
          initial="hidden"
          transition={{ duration: 0.2, ease: EXPANSION_EASE }}
          variants={{
            hidden: { height: 0, opacity: 0, y: -20 },
            visible: { height: "auto", opacity: 1, y: 0 }
          }}
        >
          <div className="space-y-2">
            {recipients.map((recipient, index) => (
              <H6
                className="flex items-center space-x-2 font-normal"
                key={index}
              >
                <SearchAccounts
                  error={hasInvalidRecipientAddress(recipient.address)}
                  errorMessage={
                    hasInvalidRecipientAddress(recipient.address)
                      ? t("common.errors.invalidAddress")
                      : undefined
                  }
                  hideDropdown={isAddress(recipient.address)}
                  onAccountSelected={(account) =>
                    updateRecipient(index, account.owner)
                  }
                  onChange={(event) =>
                    updateRecipient(index, event.target.value)
                  }
                  placeholder={formatTranslation(
                    t("home.composer.collect.recipientAddressPlaceholder"),
                    { address: ADDRESS_PLACEHOLDER }
                  )}
                  value={recipient.address}
                />
                <div className="w-1/3">
                  <Input
                    iconRight="%"
                    max="100"
                    min="1"
                    onChange={(event) =>
                      onChangeRecipientOrPercent(
                        index,
                        event.target.value,
                        "percent"
                      )
                    }
                    placeholder="5"
                    type="number"
                    value={recipient.percent}
                  />
                </div>
                <button
                  className="relative inline-flex before:absolute before:-inset-3 before:content-['']"
                  onClick={() => handleRemoveRecipient(index)}
                  type="button"
                >
                  <XCircleIcon className="size-icon-lg" />
                </button>
              </H6>
            ))}
          </div>
          <div className="flex items-center justify-between">
            {recipients.length >= 4 ? (
              <div />
            ) : (
              <Button
                icon={<PlusIcon className="size-icon-2xs" />}
                onClick={() => {
                  if (!collectAction.payToCollect) return;
                  setCollectType({
                    payToCollect: {
                      ...collectAction.payToCollect,
                      recipients: [...recipients, { address: "", percent: 0 }]
                    }
                  });
                }}
                outline
                size="sm"
              >
                {t("home.composer.collect.addRecipient")}
              </Button>
            )}
            <Button
              icon={<ArrowsRightLeftIcon className="size-icon-2xs" />}
              onClick={handleSplitEvenly}
              outline
              size="sm"
            >
              {t("home.composer.collect.splitEvenly")}
            </Button>
          </div>
          {splitTotal > 100 ? (
            <H6 className="text-danger-text" role="alert">
              {t("home.composer.collect.splitExceeds")}{" "}
              <span>{splitTotal}</span>%
            </H6>
          ) : null}
          {splitTotal < 100 ? (
            <H6 className="text-danger-text" role="alert">
              {t("home.composer.collect.splitBelow")} <span>{splitTotal}</span>%
            </H6>
          ) : null}
          {isRecipientsDuplicated ? (
            <H6 className="text-danger-text" role="alert">
              {t("home.composer.collect.duplicateRecipient")}
            </H6>
          ) : null}
        </motion.div>
      ) : null}
    </div>
  );
};

export default SplitConfig;
