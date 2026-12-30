import { XMarkIcon } from "@heroicons/react/24/outline";
import { CheckIcon } from "@heroicons/react/24/solid";
import { lazy, memo, Suspense, useEffect, useState } from "react";
import Button from "@/components/Shared/UI/Button";
import Image from "@/components/Shared/UI/Image";
import Modal from "@/components/Shared/UI/Modal";
import cn from "@/helpers/cn";
import { readInterests } from "@/helpers/communityInterests";
import {
  dismissFirstSteps,
  type FirstStepKey,
  readFirstSteps,
  subscribeFirstSteps
} from "@/helpers/firstSteps";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { trackFunnel } from "@/helpers/trackFunnel";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const InterestPicker = lazy(() => import("./InterestPicker"));
const ProfileStep = lazy(() => import("./FirstSteps/ProfileStep"));
const FollowStep = lazy(() => import("./FirstSteps/FollowStep"));
const CommunityStep = lazy(() => import("./FirstSteps/CommunityStep"));
const ModalComposer = lazy(() => import("@/components/Composer/ModalComposer"));

const STEPS: { key: FirstStepKey; labelKey: TranslationKey }[] = [
  { key: "profile", labelKey: "home.firstSteps.profile" },
  { key: "follow", labelKey: "home.firstSteps.follow" },
  { key: "joinGroup", labelKey: "home.firstSteps.joinGroup" },
  { key: "firstPost", labelKey: "home.firstSteps.firstPost" }
];

type View = "interests" | FirstStepKey | "done";

/** Lets Home stay quiet after the reader closes the dialog once this visit. */
let shownThisVisit = false;

/** Waits for the feed to paint first, so the dialog never competes with LCP. */
const OPEN_DELAY_MS = 800;

const StepFallback = () => <div className="min-h-64" />;

/**
 * Getting-started wizard for a freshly created account. Interests, then photo
 * and bio, follows, a community and the first post — one after another in the
 * same dialog, so the reader never leaves Home to finish a step. Opens once
 * per visit after signup (see `startFirstSteps`) until every step is done or
 * the reader hides it for good.
 */
const FirstStepsModal = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const address = currentAccount?.address;
  const [state, setState] = useState(() =>
    address ? readFirstSteps(address) : null
  );
  const [show, setShow] = useState(false);
  const [view, setView] = useState<View>("interests");

  // Steps finish elsewhere (a follow, a join, a post) while Home stays mounted.
  useEffect(() => {
    if (!address) {
      return;
    }

    const sync = () => setState(readFirstSteps(address));
    sync();

    return subscribeFirstSteps(sync);
  }, [address]);

  const hasProfile = Boolean(
    currentAccount?.metadata?.picture && currentAccount.metadata.bio
  );
  const isDone = (key: FirstStepKey) =>
    key === "profile" ? hasProfile : Boolean(state?.done.includes(key));
  const isComplete = STEPS.every((step) => isDone(step.key));

  useEffect(() => {
    if (!address || !state || isComplete || shownThisVisit) {
      return;
    }

    const timer = window.setTimeout(() => {
      shownThisVisit = true;
      const firstOpen = STEPS.find((step) => !isDone(step.key));
      setView(
        readInterests(address) === null
          ? "interests"
          : (firstOpen?.key ?? "done")
      );
      setShow(true);
    }, OPEN_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [address, isComplete, state]);

  // The composer posts from inside the wizard; once the post is
  // indexed the last step is done and the wizard moves on by itself.
  const isFirstPostDone = Boolean(state?.done.includes("firstPost"));
  useEffect(() => {
    if (view === "firstPost" && isFirstPostDone) {
      trackFunnel("onboarding_step", { action: "done", step: "firstPost" });
      setView("done");
    }
  }, [isFirstPostDone, view]);

  useEffect(() => {
    if (show) {
      trackFunnel("onboarding_step", { action: "view", step: view });
    }
  }, [show, view]);

  if (!address || !state) {
    return null;
  }

  const stepIndex = STEPS.findIndex((step) => step.key === view);
  const goNext = (action: "done" | "skip") => {
    trackFunnel("onboarding_step", { action, step: view });

    if (view === "interests") {
      setView("profile");
      return;
    }

    setView(STEPS[stepIndex + 1]?.key ?? "done");
  };

  const handleNext = () => goNext("done");
  const handleSkip = () => goNext("skip");

  const handleClose = () => {
    trackFunnel("onboarding_step", { action: "close", step: view });
    setShow(false);
  };

  const handleDismiss = () => {
    dismissFirstSteps(address);
    setShow(false);
  };

  const title =
    view === "done"
      ? t("home.firstSteps.allDone")
      : stepIndex >= 0
        ? t(STEPS[stepIndex].labelKey)
        : t("home.firstSteps.title");

  return (
    <Modal
      onClose={handleClose}
      show={show}
      size={view === "firstPost" ? "sm" : "xs"}
    >
      <div className="px-5 pt-5 pb-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <span
            aria-hidden
            className={cn(
              "flex size-12 items-center justify-center rounded-control",
              view === "done" ? "bg-brand-500 text-white" : "bg-brand-500/10"
            )}
          >
            {view === "done" ? (
              <CheckIcon className="size-icon-lg" />
            ) : (
              <Image
                alt=""
                className="size-7"
                height={32}
                src="/logo-nav.png"
                width={32}
              />
            )}
          </span>
          <button
            aria-label={t("common.accessibility.close")}
            className={cn(
              "-mt-1.5 -mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-surface-hover hover:text-text-primary",
              FOCUS_RING_CLASS
            )}
            onClick={handleClose}
            type="button"
          >
            <XMarkIcon aria-hidden className="size-icon-lg" />
          </button>
        </div>
        {stepIndex >= 0 ? (
          <p className="mt-4 font-medium text-brand-text text-sm">
            {t("home.firstSteps.title")}
          </p>
        ) : null}
        <h2
          className={cn(
            "font-semibold text-2xl text-text-primary tracking-tight",
            stepIndex >= 0 ? "mt-1" : "mt-4"
          )}
        >
          {title}
        </h2>
        {view === "interests" ? (
          <p className="mt-1 text-pretty text-sm text-text-secondary">
            {t("home.firstSteps.subtitle")}
          </p>
        ) : view === "done" ? (
          <p className="mt-1 text-pretty text-sm text-text-secondary">
            {t("home.firstSteps.allDoneBody")}
          </p>
        ) : null}
        {stepIndex >= 0 ? (
          // Where the reader is in the series; the title says the same.
          <div aria-hidden className="mt-4 flex items-center gap-3">
            <div className="flex flex-1 gap-1">
              {STEPS.map((step, index) => (
                <span
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors duration-150 ease-standard",
                    index <= stepIndex ? "bg-brand-500" : "bg-surface-inset"
                  )}
                  key={step.key}
                />
              ))}
            </div>
            <span className="font-medium text-text-secondary text-xs tabular-nums">
              {stepIndex + 1}/{STEPS.length}
            </span>
          </div>
        ) : null}
      </div>

      <Suspense fallback={<StepFallback />}>
        {view === "interests" ? (
          <div className="px-5 pb-5 sm:px-6">
            <InterestPicker address={address} onFinish={handleNext} />
          </div>
        ) : view === "profile" ? (
          <ProfileStep onNext={handleNext} onSkip={handleSkip} />
        ) : view === "follow" ? (
          <FollowStep onNext={handleNext} onSkip={handleSkip} />
        ) : view === "joinGroup" ? (
          <CommunityStep onNext={handleNext} onSkip={handleSkip} />
        ) : view === "firstPost" ? (
          <>
            <div className="border-border-subtle border-t">
              <ModalComposer />
            </div>
            <div className="flex justify-center px-5 py-2">
              <button
                className={cn(
                  "min-h-11 rounded-control px-3 text-sm text-text-secondary hover:text-text-primary",
                  FOCUS_RING_CLASS
                )}
                onClick={handleSkip}
                type="button"
              >
                {t("experience.skip")}
              </button>
            </div>
          </>
        ) : (
          <div className="px-5 pb-5 sm:px-6">
            <Button className="w-full" onClick={handleDismiss}>
              {t("home.firstSteps.goToFeed")}
            </Button>
          </div>
        )}
      </Suspense>
    </Modal>
  );
};

export default memo(FirstStepsModal);
