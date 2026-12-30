import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { useMemo, useState } from "react";
import { z } from "zod";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { Form, useZodForm } from "@/components/Shared/UI/Form";
import Select from "@/components/Shared/UI/Select";
import TextArea from "@/components/Shared/UI/TextArea";
import errorToast from "@/helpers/errorToast";
import { getAccountReportReasonLabelKey } from "@/helpers/reportReasonLabels";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountFragment,
  AccountReportReason,
  useReportAccountMutation
} from "@/indexer/generated";

interface ReportAccountProps {
  account?: AccountFragment;
}

const ReportAccount = ({ account }: ReportAccountProps) => {
  const { t } = useLocale();
  const [reason, setReason] = useState("");

  const ValidationSchema = useMemo(
    () =>
      z.object({
        additionalComment: z.string().max(260, {
          message: t("shared.report.validation.commentMax")
        })
      }),
    [t]
  );

  const form = useZodForm({
    schema: ValidationSchema
  });

  const [createReport, { data, error, loading }] = useReportAccountMutation({
    onError: (error) => errorToast(error)
  });

  const reportAccount = async ({
    additionalComment
  }: z.infer<typeof ValidationSchema>) => {
    umami.track("report_account");
    const response = await createReport({
      variables: {
        request: {
          account: account?.address,
          additionalComment,
          reason: reason as AccountReportReason
        }
      }
    });

    return response;
  };

  return (
    <div onClick={stopEventPropagation}>
      {data?.reportAccount === null ? (
        <EmptyState
          hideCard
          icon={<CheckCircleIcon className="size-icon-hero" />}
          message={t("shared.report.successAccount")}
        />
      ) : account ? (
        <div className="p-5">
          <Card className="p-3">
            <SingleAccount
              account={account}
              hideFollowButton
              hideUnfollowButton
              showUserPreview={false}
            />
          </Card>
          <div className="divider my-5" />
          <Form className="space-y-4" form={form} onSubmit={reportAccount}>
            {error ? (
              <ErrorMessage error={error} title={t("shared.report.failed")} />
            ) : null}
            <div>
              <div className="label">{t("shared.report.type")}</div>
              <Select
                onChange={(value) => setReason(value)}
                options={Object.entries(AccountReportReason).map(
                  ([key, value]) => ({
                    label: t(getAccountReportReasonLabelKey(key)),
                    selected: reason === value,
                    value
                  })
                )}
                placeholder={t("shared.report.selectType")}
              />
            </div>
            {reason ? (
              <>
                <TextArea
                  label={t("shared.report.description")}
                  placeholder={t("shared.report.descriptionPlaceholder")}
                  {...form.register("additionalComment")}
                />
                <Button
                  className="flex w-full justify-center"
                  disabled={loading}
                  loading={loading}
                  type="submit"
                >
                  {t("shared.report.submit")}
                </Button>
              </>
            ) : null}
          </Form>
        </div>
      ) : null}
    </div>
  );
};

export default ReportAccount;
