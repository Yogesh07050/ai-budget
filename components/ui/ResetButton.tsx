import { Button } from "./Button";

interface ResetButtonProps {
  onClick: () => void;
  label?: string;
}

export function ResetButton({ onClick, label = "Reset" }: ResetButtonProps) {
  return (
    <Button type="button" variant="ghost" onClick={onClick}>
      {label}
    </Button>
  );
}
