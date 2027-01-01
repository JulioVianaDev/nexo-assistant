import { useEffect, useRef } from "react";

const NEAR_BOTTOM_PX = 120;

/** Follows new content unless the person scrolled up to read. */
export function useStickToBottom<T extends HTMLElement>(
    resetKey: string,
) {
    const scrollRef = useRef<T>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const isPinned = useRef(true);

    useEffect(() => {
        const element = scrollRef.current;
        const content = contentRef.current;
        if (!element || !content) return;
        isPinned.current = true;
        const follow = () => {
            if (isPinned.current) {
                element.scrollTop = element.scrollHeight;
            }
        };
        let lastTop = element.scrollTop;
        const onScroll = () => {
            const top = element.scrollTop;
            const gap = element.scrollHeight - top - element.clientHeight;
            if (gap < NEAR_BOTTOM_PX) {
                isPinned.current = true;
            } else if (top < lastTop) {
                // Only going up is the person's choice: the gap also grows
                // when a tall card arrives just after an automatic scroll.
                isPinned.current = false;
            }
            lastTop = top;
        };
        const observer = new ResizeObserver(follow);
        observer.observe(content);
        observer.observe(element);
        element.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            observer.disconnect();
            element.removeEventListener("scroll", onScroll);
        };
    }, [resetKey]);

    return {
        scrollRef,
        contentRef,
        pin: () => {
            isPinned.current = true;
        },
    };
}
