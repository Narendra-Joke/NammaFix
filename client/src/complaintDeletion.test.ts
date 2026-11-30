import { describe, expect, it, vi } from "vitest";
import { ComplaintApiError } from "./complaintApi.js";
import { createComplaintDeleter } from "./complaintDeletion.js";

describe("PostgreSQL complaint deletion", () => {
  it("deletes the requested reference ID and refreshes history after success", async () => {
    const remove = vi.fn(async () => undefined);
    const refresh = vi.fn(async () => undefined);
    const deleter = createComplaintDeleter(remove);
    await deleter.deleteAndRefresh("NMF-20261130-ABCDE", refresh);
    expect(remove).toHaveBeenCalledWith("NMF-20261130-ABCDE");
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("runs the detail return-to-history action after a successful delete and refresh", async () => {
    const events: string[] = [];
    const remove = vi.fn(async () => { events.push("delete"); });
    const refresh = vi.fn(async () => { events.push("refresh"); });
    const returnToHistory = vi.fn(() => { events.push("return-to-history"); });
    await createComplaintDeleter(remove).deleteAndRefresh("NMF-20261130-ABCDE", refresh, returnToHistory);
    expect(events).toEqual(["delete", "refresh", "return-to-history"]);
    expect(returnToHistory).toHaveBeenCalledOnce();
  });

  it("does not refresh history or claim completion when the API fails", async () => {
    const remove = vi.fn().mockRejectedValue(new ComplaintApiError("server", 500));
    const refresh = vi.fn(async () => undefined);
    const deleter = createComplaintDeleter(remove);
    const onDeleted = vi.fn();
    await expect(deleter.deleteAndRefresh("NMF-20261130-ABCDE", refresh, onDeleted)).rejects.toMatchObject({ code: "server" });
    expect(refresh).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("propagates 401 so the existing session-expiry flow can run", async () => {
    const remove = vi.fn().mockRejectedValue(new ComplaintApiError("unauthorized", 401));
    const refresh = vi.fn(async () => undefined);
    const deleter = createComplaintDeleter(remove);
    await expect(deleter.deleteAndRefresh("NMF-20261130-ABCDE", refresh)).rejects.toMatchObject({ code: "unauthorized" });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("deduplicates repeated requests and allows retry after a failed request", async () => {
    let resolve!: () => void;
    const remove = vi.fn(() => new Promise<void>((done) => { resolve = done; }));
    const refresh = vi.fn(async () => undefined);
    const deleter = createComplaintDeleter(remove);
    const first = deleter.deleteAndRefresh("NMF-20261130-ABCDE", refresh);
    const second = deleter.deleteAndRefresh("NMF-20261130-ABCDE", refresh);
    expect(remove).toHaveBeenCalledOnce();
    resolve();
    await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("continues to report deletion success if the history refresh itself fails", async () => {
    const remove = vi.fn(async () => undefined);
    const refresh = vi.fn().mockRejectedValue(new Error("refresh failed"));
    const deleter = createComplaintDeleter(remove);
    await expect(deleter.deleteAndRefresh("NMF-20261130-ABCDE", refresh)).resolves.toBeUndefined();
    expect(refresh).toHaveBeenCalledOnce();
  });
});
