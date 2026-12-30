import { H4 } from "@/components/Shared/UI/Typography";

interface AuthMessageProps {
  description: string;
  title: string;
}

const AuthMessage = ({ description, title }: AuthMessageProps) => (
  <div className="space-y-2">
    <H4>{title}</H4>
    <div className="text-sm text-text-secondary">{description}</div>
  </div>
);

export default AuthMessage;
