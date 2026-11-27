import { Sprout } from "lucide-react";


export function LogoMark({ className }: { className?: string }) {
  return (
    <span className="flex size-10 items-center justify-center rounded-xl bg-[#1f6b45] text-white">
      <Sprout className="size-5" aria-hidden="true" />
    </span>
  );
}
