import Image from "next/image";
import type { TechnologyItemData } from "@/types/portfolio";

interface TechnologyItemProps {
  item: TechnologyItemData;
}

/**
 * Individual technology row inside a ToolkitCategoryCard.
 * Uses optical 26x26px icon sizing and DM Mono label matching 05 ToolKit.png.
 */
export function TechnologyItem({ item }: TechnologyItemProps) {
  return (
    <div
      className="flex items-center gap-3.5"
      title={item.shortUsageDescription ?? undefined}
    >
      <div className="flex h-7 w-7 shrink-0 items-center justify-center">
        <Image
          src={item.iconUrl}
          alt={item.name}
          width={26}
          height={26}
          className="h-[26px] w-[26px] object-contain"
        />
      </div>
      <span className="font-mono text-sm leading-snug text-[var(--color-ink)] sm:text-[15px]">
        {item.name}
      </span>
    </div>
  );
}
