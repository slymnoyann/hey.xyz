import { memo } from "react";
import Card from "@/components/Shared/UI/Card";

interface PostWarningProps {
  message: string;
}

const PostWarning = ({ message }: PostWarningProps) => {
  return (
    <Card className="!bg-surface-inset m-5" variant="panel">
      <div className="px-4 py-3 text-sm">{message}</div>
    </Card>
  );
};

export default memo(PostWarning);
