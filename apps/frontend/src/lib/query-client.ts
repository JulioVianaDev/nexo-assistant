import { QueryClient } from "@tanstack/react-query";

/** Outside React too, so ending the session can clear the cache. */
export const queryClient = new QueryClient();
