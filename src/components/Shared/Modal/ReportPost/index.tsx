import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { useMemo, useState } from "react";
import { z } from "zod";
import Button from "@/components/Shared/UI/Button";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { Form, useZodForm } from "@/components/Shared/UI/Form";
import Select from "@/components/Shared/UI/Select";
import TextArea from "@/components/Shared/UI/TextArea";
import errorToast from "@/helpers/errorToast";
import { getPostReportReasonLabelKey } from "@/helpers/reportReasonLabels";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { PostReportReason, useReportPostMutation } from "@/indexer/generated";

interface ReportPostProps {
  postId?: string;
}

const ReportPost = ({ postId }: ReportPostProps) => {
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

  const [createReport, { data, error, loading }] = useReportPostMutation({
    onError: (error) => errorToast(error)
  });

  const reportPost = async ({
    additionalComment
  }: z.infer<typeof ValidationSchema>) => {
    umami.track("report_post");
    return await createReport({
      variables: {
        request: {
          additionalComment,
          post: postId,
          reason: reason as PostReportReason
        }
      }
    });
  };

  return (
    <div onClick={stopEventPropagation}>
      {data?.reportPost === null ? (
        <EmptyState
          hideCard
          icon={<CheckCircleIcon className="size-icon-hero" />}
          message={t("shared.report.successPost")}
        />
      ) : postId ? (
        <div className="p-5">
          <Form className="space-y-4" form={form} onSubmit={reportPost}>
            {error ? (
              <ErrorMessage error={error} title={t("shared.report.failed")} />
            ) : null}
            <div>
              <div className="label">{t("shared.report.type")}</div>
              <Select
                onChange={(value) => setReason(value)}
                options={Object.entries(PostReportReason).map(
                  ([key, value]) => ({
                    label: t(getPostReportReasonLabelKey(key)),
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

export default ReportPost;
