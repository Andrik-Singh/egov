import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";

type SpinnerProps = Omit<
  React.ComponentProps<"svg">,
  "className" | "strokeWidth"
> & {
  className?: string;
  strokeWidth?: number;
};

const Spinner = ({ className, strokeWidth = 2, ...props }: SpinnerProps) => {
  return (
    <HugeiconsIcon
      icon={Loading03Icon}
      strokeWidth={strokeWidth}
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      className={`size-4 animate-spin ${className || ""}`}
      {...props}
    />
  );
};

export { Spinner };
