import { useEffect, useState } from "react";
import { socket, useSocketV1 } from "./socket";

/** Grace period so the first connection doesn't flash a warning. */
const GRACE_MS = 3000;

export function useSocketStatus(): boolean {
    const [isConnected, setIsConnected] = useState(true);
    useSocketV1("connect", () => setIsConnected(true), []);
    useSocketV1("disconnect", () => setIsConnected(false), []);

    useEffect(() => {
        const timer = setTimeout(
            () => setIsConnected(socket.instance?.connected === true),
            GRACE_MS,
        );
        return () => clearTimeout(timer);
    }, []);

    return isConnected;
}
