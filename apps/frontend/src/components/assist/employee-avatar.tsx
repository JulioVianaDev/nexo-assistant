import { getInitials } from "@/lib/assist-format";
import { cn } from "@/lib/utils";

const PALETTE = [
    "bg-[#dce9f7] text-[#0062c4]",
    "bg-[#f6e3d3] text-[#9a4a12]",
    "bg-[#e6e1f7] text-[#5b3fc4]",
    "bg-[#ddf0e6] text-[#1e7a4c]",
    "bg-[#f7e1e6] text-[#a3324f]",
    "bg-[#fbefd0] text-[#8a6100]",
];

/** The same person always gets the same colour. */
export function EmployeeAvatar({
    name,
    className,
}: {
    name: string;
    className?: string;
}) {
    const hash = [...name].reduce(
        (sum, char) => sum + char.charCodeAt(0),
        0,
    );
    return (
        <span
            aria-hidden="true"
            className={cn(
                "flex size-[46px] shrink-0 items-center justify-center rounded-full text-[15.5px] font-semibold",
                PALETTE[hash % PALETTE.length],
                className,
            )}
        >
            {getInitials(name)}
        </span>
    );
}
