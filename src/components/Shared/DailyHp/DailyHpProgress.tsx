import DailyHpFlowerSlots from "@/components/Shared/DailyHp/DailyHpFlowerSlots";
import { dailyProgress } from "@/helpers/dailyHpCard";
import type { DailyHpClaimStatus } from "@/helpers/supabase/dailyHpClaim";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

const DailyHpProgress = ({ status }: { status: DailyHpClaimStatus }) => {
  const { t } = useLocale();
  const { done, paid, earned, bonus, claimable, taskHp, total } =
    dailyProgress(status);
  const count = status.tasks.length;
  return (
    <div className="space-y-1.5 text-xs tabular-nums">
      <div className="flex items-center justify-between gap-2">
        <span className="whitespace-nowrap font-semibold text-text-primary">
          {t("sidebar.dailyHpClaim.tasks.heading")} {done}/{count}
        </span>
        <DailyHpFlowerSlots done={done} paid={paid} total={count} />
      </div>
      <p className="text-pretty text-text-secondary">
        {formatTranslation(t("experience.hpSplit"), {
          claimable,
          earned,
          taskHp
        })}
      </p>
      <p aria-live="polite" className="font-semibold text-text-primary">
        {bonus > 0
          ? `${t("sidebar.dailyHpClaim.card.stampBonus")} +${bonus} HP · `
          : null}
        {formatTranslation(t("experience.today"), { total })}
      </p>
    </div>
  );
};
export default DailyHpProgress;
