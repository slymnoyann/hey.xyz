import {
  ArrowsRightLeftIcon,
  CubeTransparentIcon,
  DocumentTextIcon,
  LinkIcon
} from "@heroicons/react/24/outline";
import { MetadataTransactionType } from "@lens-protocol/metadata";
import { useState } from "react";
import Button from "@/components/Shared/UI/Button";
import { FieldError } from "@/components/Shared/UI/FieldError";
import Input from "@/components/Shared/UI/Input";
import Modal from "@/components/Shared/UI/Modal";
import cn from "@/helpers/cn";
import { isValidTxHash } from "@/helpers/getTransactionExplorerUrl";
import { FORM_CONTROL_FONT_CLASS } from "@/helpers/interactionStyles";
import normalizeHttpUrl from "@/helpers/normalizeHttpUrl";
import { useLocale } from "@/hooks/useLocale";
import {
  type PostSpecialMetadataKind,
  usePostSpecialMetadataStore
} from "@/store/non-persisted/post/usePostSpecialMetadataStore";

type FormKind = PostSpecialMetadataKind | null;

const LENS_CHAIN_ID = 232;

interface SpecialMetadataPickerProps {
  onClose: () => void;
  show: boolean;
}

const SpecialMetadataPicker = ({
  onClose,
  show
}: SpecialMetadataPickerProps) => {
  const { t } = useLocale();
  const {
    articleTitle,
    embedUrl,
    kind,
    mintLink,
    setArticle,
    setEmbed,
    setMint,
    setTransaction,
    transaction
  } = usePostSpecialMetadataStore();
  const [formKind, setFormKind] = useState<FormKind>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftUrl, setDraftUrl] = useState("");
  const [draftTxHash, setDraftTxHash] = useState("");
  const [draftChainId, setDraftChainId] = useState(String(LENS_CHAIN_ID));
  const [draftTxType, setDraftTxType] = useState<MetadataTransactionType>(
    MetadataTransactionType.OTHER
  );
  const [formError, setFormError] = useState("");

  const handleOpenForm = (next: PostSpecialMetadataKind) => {
    setFormError("");
    setFormKind(next);
    onClose();
    setDraftTitle(kind === "article" ? articleTitle : "");
    setDraftUrl(next === "embed" ? embedUrl : next === "mint" ? mintLink : "");
    setDraftTxHash(transaction?.txHash ?? "");
    setDraftChainId(String(transaction?.chainId ?? LENS_CHAIN_ID));
    setDraftTxType(transaction?.type ?? MetadataTransactionType.OTHER);
  };

  const handleCloseForm = () => {
    setFormKind(null);
    setFormError("");
  };

  const handleSave = () => {
    if (formKind === "article") {
      setArticle(draftTitle);
      handleCloseForm();
      return;
    }

    if (formKind === "embed" || formKind === "mint") {
      const normalized = normalizeHttpUrl(draftUrl);
      if (!normalized) {
        setFormError(t("home.composer.special.invalidUrl"));
        return;
      }

      if (formKind === "embed") {
        setEmbed(normalized);
      } else {
        setMint(normalized);
      }
      handleCloseForm();
      return;
    }

    if (formKind === "transaction") {
      const hash = draftTxHash.trim();
      const chainId = Number.parseInt(draftChainId, 10);
      if (!isValidTxHash(hash)) {
        setFormError(t("home.composer.special.invalidTxHash"));
        return;
      }
      if (!Number.isFinite(chainId) || chainId <= 0) {
        setFormError(t("home.composer.special.invalidChainId"));
        return;
      }
      setTransaction({
        chainId,
        txHash: hash,
        type: draftTxType
      });
      handleCloseForm();
    }
  };

  const formTitle =
    formKind === "article"
      ? t("home.composer.special.articleTitle")
      : formKind === "embed"
        ? t("home.composer.special.embedTitle")
        : formKind === "mint"
          ? t("home.composer.special.mintTitle")
          : formKind === "transaction"
            ? t("home.composer.special.transactionTitle")
            : "";

  return (
    <>
      <Modal
        onClose={onClose}
        show={show}
        title={t("home.composer.special.menuTitle")}
      >
        <div className="space-y-1 p-2">
          {(
            [
              {
                description: t("home.composer.special.articleHint"),
                icon: DocumentTextIcon,
                kind: "article" as const,
                label: t("home.composer.special.article")
              },
              {
                description: t("home.composer.special.embedHint"),
                icon: LinkIcon,
                kind: "embed" as const,
                label: t("home.composer.special.embed")
              },
              {
                description: t("home.composer.special.mintHint"),
                icon: CubeTransparentIcon,
                kind: "mint" as const,
                label: t("home.composer.special.mint")
              },
              {
                description: t("home.composer.special.transactionHint"),
                icon: ArrowsRightLeftIcon,
                kind: "transaction" as const,
                label: t("home.composer.special.transaction")
              }
            ] as const
          ).map((item) => (
            <button
              aria-label={item.label}
              className={cn(
                "flex min-h-11 w-full items-start gap-3 rounded-control px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover",
                kind === item.kind && "bg-brand-500/10"
              )}
              key={item.kind}
              onClick={() => handleOpenForm(item.kind)}
              type="button"
            >
              <item.icon className="mt-0.5 size-5 shrink-0 text-text-secondary" />
              <span className="min-w-0">
                <span className="block font-semibold text-sm">
                  {item.label}
                </span>
                <span className="block text-text-secondary text-xs">
                  {item.description}
                </span>
              </span>
            </button>
          ))}
        </div>
      </Modal>
      <Modal
        onClose={handleCloseForm}
        show={Boolean(formKind)}
        title={formTitle}
      >
        <div className="space-y-4 p-5">
          {formKind === "article" ? (
            <Input
              label={t("home.composer.special.articleTitleLabel")}
              onChange={(event) => setDraftTitle(event.target.value)}
              placeholder={t("home.composer.special.articleTitlePlaceholder")}
              value={draftTitle}
            />
          ) : null}
          {formKind === "embed" || formKind === "mint" ? (
            <Input
              label={
                formKind === "embed"
                  ? t("home.composer.special.embedUrlLabel")
                  : t("home.composer.special.mintUrlLabel")
              }
              onChange={(event) => setDraftUrl(event.target.value)}
              placeholder="https://"
              type="url"
              value={draftUrl}
            />
          ) : null}
          {formKind === "transaction" ? (
            <>
              <Input
                label={t("home.composer.special.txHashLabel")}
                onChange={(event) => setDraftTxHash(event.target.value)}
                placeholder="0x…"
                value={draftTxHash}
              />
              <Input
                label={t("home.composer.special.chainIdLabel")}
                onChange={(event) => setDraftChainId(event.target.value)}
                type="number"
                value={draftChainId}
              />
              <label className="block w-full">
                <span className="mb-1 block font-medium text-sm text-text-primary">
                  {t("home.composer.special.txTypeLabel")}
                </span>
                <select
                  className={cn(
                    "w-full rounded-control border border-border-default bg-surface-canvas px-3 py-2 caret-brand-500",
                    FORM_CONTROL_FONT_CLASS
                  )}
                  onChange={(event) =>
                    setDraftTxType(
                      event.target.value as MetadataTransactionType
                    )
                  }
                  value={draftTxType}
                >
                  <option value={MetadataTransactionType.ERC20}>
                    {t("post.transactionPreview.typeErc20")}
                  </option>
                  <option value={MetadataTransactionType.ERC721}>
                    {t("post.transactionPreview.typeErc721")}
                  </option>
                  <option value={MetadataTransactionType.OTHER}>
                    {t("post.transactionPreview.typeOther")}
                  </option>
                </select>
              </label>
            </>
          ) : null}
          {formError ? <FieldError message={formError} /> : null}
          <div className="flex justify-end gap-2">
            <Button onClick={handleCloseForm} outline>
              {t("home.composer.special.cancel")}
            </Button>
            <Button onClick={handleSave}>{t("home.composer.save")}</Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default SpecialMetadataPicker;
