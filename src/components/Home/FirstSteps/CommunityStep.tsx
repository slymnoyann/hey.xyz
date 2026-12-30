import PopularCommunitiesList from "@/components/Shared/Group/PopularCommunitiesList";
import StepFooter from "./StepFooter";

/** Popular communities with their join buttons, in place. */
const CommunityStep = ({
  onNext,
  onSkip
}: {
  onNext: () => void;
  onSkip: () => void;
}) => (
  <>
    <PopularCommunitiesList
      className="bg-transparent md:rounded-none md:border-0"
      showIntro={false}
    />
    <StepFooter onContinue={onNext} onSkip={onSkip} />
  </>
);

export default CommunityStep;
