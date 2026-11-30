import { deleteComplaint } from "./complaintApi.js";

export type ComplaintDeleteRequest = (referenceId: string) => Promise<void>;
export type RefreshComplaintHistory = () => Promise<unknown>;

export function createComplaintDeleter(remove: ComplaintDeleteRequest = deleteComplaint) {
  let active: { referenceId: string; promise: Promise<void> } | null = null;

  async function deleteAndRefresh(referenceId: string, refreshHistory: RefreshComplaintHistory, onDeleted?: () => void): Promise<void> {
    if (active) {
      if (active.referenceId === referenceId) return active.promise;
      throw new Error("Another complaint deletion is already in progress.");
    }
    const promise = (async () => {
      await remove(referenceId);
      try {
        await refreshHistory();
      } catch {
        // The DELETE response confirms removal; history can be retried separately.
      }
      onDeleted?.();
    })();
    active = { referenceId, promise };
    try {
      await promise;
    } finally {
      if (active?.promise === promise) active = null;
    }
  }

  return { deleteAndRefresh };
}
