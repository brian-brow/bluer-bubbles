import { initials } from "../lib/format";
import { cn } from "../lib/utils";

const SIZES = {
  sm: "size-6 text-[0.625rem]",
  md: "size-10 text-xs",
  lg: "size-11 text-sm",
};

type AvatarProps = {
  title: string;
  size?: keyof typeof SIZES;
  active?: boolean;
};

export function Avatar({ title, size = "md", active = false }: AvatarProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold tracking-tight text-secondary-foreground select-none",
        active && "bg-primary text-primary-foreground",
        SIZES[size],
      )}
    >
      {initials(title)}
    </div>
  );
}
