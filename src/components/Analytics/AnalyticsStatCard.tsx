import type { ReactNode } from "react";
import Card from "@/components/Shared/UI/Card";

interface AnalyticsStatCardProps {
  label: string;
  value: ReactNode;
}

const AnalyticsStatCard = ({ label, value }: AnalyticsStatCardProps) => (
  <Card
    className="flex h-full min-w-0 flex-col gap-1 px-4 py-3"
    variant="panel"
  >
    <span className="text-text-secondary text-xs">{label}</span>
    <span className="truncate font-semibold text-2xl text-text-primary tabular-nums">
      {value}
    </span>
  </Card>
);

export default AnalyticsStatCard;
