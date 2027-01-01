import { socket } from "@/api/socket";
import { queryClient } from "@/lib/query-client";
import { useUserStore } from "@/zustand/user.store";

let isEnding = false;

/**
 * The only way out of the application, by the "Sair" button or by a 401:
 * clears the React Query cache and the localStorage, then opens the login.
 */
export function endSession(): void {
    // Several requests may get a 401 at the same time.
    if (isEnding) return;
    isEnding = true;
    void socket.signOut();
    queryClient.clear();
    useUserStore.setState({ userAuth: null, user: null });
    localStorage.clear();
    // A full load also drops whatever is still in memory.
    window.location.replace("/login");
}
