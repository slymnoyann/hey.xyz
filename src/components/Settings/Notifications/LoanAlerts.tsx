import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ToggleRow from "@/components/Settings/Notifications/ToggleRow";
import { FieldError } from "@/components/Shared/UI/FieldError";
import { resolveLoanAlerts } from "@/helpers/push/webPushController";
import { useLocale } from "@/hooks/useLocale";

/**
 * Switches loan alerts off without giving up the other pushes. Stays away until
 * the backend has said how it stands: a guess would promise a warning that may
 * never come.
 */
const LoanAlerts = ({ accountAddress }: { accountAddress: string }) => {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const queryKey = ["push-loan-alerts", accountAddress.toLowerCase()];
  const { data: isOn } = useQuery({
    queryFn: () => resolveLoanAlerts(accountAddress),
    queryKey,
    refetchOnWindowFocus: false,
    retry: 1
  });
  const { isError, isPending, mutate, variables } = useMutation({
    mutationFn: (next: boolean) => resolveLoanAlerts(accountAddress, next),
    onSuccess: (saved) => queryClient.setQueryData(queryKey, saved)
  });

  if (isOn === undefined) {
    return null;
  }

  return (
    <>
      <ToggleRow
        description={t("settings.notificationsPage.loanAlertsDescription")}
        disabled={isPending}
        // Shown as chosen while it saves; a failed save falls back by itself.
        on={isPending ? variables : isOn}
        setOn={mutate}
        title={t("settings.notificationsPage.loanAlertsTitle")}
      />
      {isError ? (
        <FieldError
          message={t("settings.notificationsPage.loanAlertsFailed")}
        />
      ) : null}
    </>
  );
};

export default LoanAlerts;
