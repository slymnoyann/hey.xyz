import Toggle from "@/components/Shared/UI/Toggle";
import { Text } from "@/components/Shared/UI/Typography";

interface ToggleRowProps {
  description: string;
  disabled: boolean;
  on: boolean;
  setOn: (on: boolean) => void;
  title: string;
}

const ToggleRow = ({
  description,
  disabled,
  on,
  setOn,
  title
}: ToggleRowProps) => (
  <div className="flex min-h-11 items-start justify-between gap-4">
    <div className="min-w-0 space-y-1">
      <Text className="font-semibold">{title}</Text>
      <p className="text-sm text-text-secondary">{description}</p>
    </div>
    <Toggle ariaLabel={title} disabled={disabled} on={on} setOn={setOn} />
  </div>
);

export default ToggleRow;
