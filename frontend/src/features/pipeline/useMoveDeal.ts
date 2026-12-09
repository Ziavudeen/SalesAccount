import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/api/client";
import { keys } from "@/api/keys";
import { refreshAfterChange } from "@/api/refresh";
import type { Board, Deal } from "@/api/types";
import type { Stage } from "@/lib/stages";

export type Move = {
  id: number;
  stage: Stage;
  above_id: number | null;
  below_id: number | null;
  /** The board as it was, to go back to if the move isn't saved. */
  before: Board;
  /** The board after the move, shown before the server replies (BRD-7). */
  next: Board;
  /** Said once the move is saved, such as "Moved to Won. …". */
  message: string | null;
};

function moveFailure(error: unknown): string {
  // A neighbour moved meanwhile: the API's own words say the board reloads.
  if (error instanceof ApiError && error.status === 409 && error.detail) return error.detail;
  return "The move wasn't saved. Check that Accountable is still running, then try again.";
}

/**
 * Moves a card: the cached board changes at once, the move is sent, and the
 * board goes back with a message if it fails. Either way the board, the deals
 * and the dashboard are fetched again afterwards (spec 2.7).
 */
export function useMoveDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stage, above_id, below_id }: Move) => api.post<Deal>(`/deals/${id}/move`, { stage, above_id, below_id }),
    onMutate: async (move) => {
      queryClient.setQueryData(keys.pipeline, move.next);
      await queryClient.cancelQueries({ queryKey: keys.pipeline });
      // A fetch that was cancelled puts back the board it started from.
      queryClient.setQueryData(keys.pipeline, move.next);
    },
    onError: (error, move) => {
      queryClient.setQueryData(keys.pipeline, move.before);
      toast.error(moveFailure(error));
    },
    onSuccess: (_deal, move) => {
      if (move.message) toast.success(move.message);
    },
    onSettled: () => refreshAfterChange(queryClient),
  });
}
