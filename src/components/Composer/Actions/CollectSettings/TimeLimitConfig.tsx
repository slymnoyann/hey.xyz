import { ClockIcon } from "@heroicons/react/24/outline";
import { motion } from "motion/react";
import ToggleWithHelper from "@/components/Shared/ToggleWithHelper";
import RangeSlider from "@/components/Shared/UI/RangeSlider";
import formatLocalizedDateTime from "@/helpers/datetime/formatLocalizedDateTime";
import { useLocale } from "@/hooks/useLocale";
import { useCollectActionStore } from "@/store/non-persisted/post/useCollectActionStore";
import type { CollectActionType } from "@/types/hey";
import { EXPANSION_EASE } from "@/variants";

interface TimeLimitConfigProps {
  setCollectType: (data: CollectActionType) => void;
}

const MS_PER_DAY = 86_400_000;

const addDaysFromNow = (days: number): string =>
  new Date(Date.now() + days * MS_PER_DAY).toISOString();

const daysFromNow = (isoDate: string): number =>
  Math.max(
    1,
    Math.round((new Date(isoDate).getTime() - Date.now()) / MS_PER_DAY)
  );

const TimeLimitConfig = ({ setCollectType }: TimeLimitConfigProps) => {
  const { t } = useLocale();
  const { collectAction } = useCollectActionStore((state) => state);

  return (
    <div className="mt-5">
      <ToggleWithHelper
        description={t("home.composer.collect.timeLimitDescription")}
        heading={t("home.composer.collect.timeLimitHeading")}
        icon={<ClockIcon className="size-icon-lg" />}
        on={Boolean(collectAction.endsAt)}
        setOn={() =>
          setCollectType({
            endsAt: collectAction.endsAt ? null : addDaysFromNow(1)
          })
        }
      />
      {collectAction.endsAt ? (
        <motion.div
          animate="visible"
          className="mt-4 ml-8 space-y-2 text-sm"
          initial="hidden"
          transition={{ duration: 0.2, ease: EXPANSION_EASE }}
          variants={{
            hidden: { height: 0, opacity: 0, y: -20 },
            visible: { height: "auto", opacity: 1, y: 0 }
          }}
        >
          <div>
            {t("home.composer.collect.numberOfDays")}{" "}
            <b>{formatLocalizedDateTime(collectAction.endsAt, "session")}</b>
          </div>
          <RangeSlider
            defaultValue={[daysFromNow(collectAction.endsAt)]}
            displayValue={daysFromNow(collectAction.endsAt).toString()}
            max={100}
            min={1}
            onValueChange={(value) =>
              setCollectType({
                endsAt: addDaysFromNow(Number(value[0]))
              })
            }
            showValueInThumb
          />
        </motion.div>
      ) : null}
    </div>
  );
};

export default TimeLimitConfig;
