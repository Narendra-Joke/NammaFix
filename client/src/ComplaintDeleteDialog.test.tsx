import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ComplaintReport } from "@nammafix/shared";
import ComplaintDeleteDialog from "./ComplaintDeleteDialog.js";
import { deleteCopy } from "./deleteCopy.js";

const report: ComplaintReport = {
  referenceId: "NMF-20261130-ABCDE",
  description: "Garbage is piling up near Jayanagar.",
  category: "garbage",
  location: "Jayanagar",
  urgency: "medium",
  createdAt: "2026-11-30T08:00:00.000Z",
  status: "saved_locally"
};

describe("complaint deletion confirmation", () => {
  it("shows a confirmation dialog with the shared-account warning and reference ID", () => {
    const html = renderToStaticMarkup(<ComplaintDeleteDialog report={report} copy={deleteCopy.en} busy={false} error={false} onCancel={() => undefined} onConfirm={() => undefined} />);
    expect(html).toContain('role="alertdialog"');
    expect(html).toContain("aria-modal=\"true\"");
    expect(html).toContain(report.referenceId);
    expect(html).toContain(deleteCopy.en.dialogDescription);
    expect(html).toContain(deleteCopy.en.cancel);
    expect(html).toContain(deleteCopy.en.confirm);
  });

  it("cancel closes the dialog without invoking confirmation", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const element = ComplaintDeleteDialog({ report, copy: deleteCopy.en, busy: false, error: false, onCancel, onConfirm });
    const findCancel = (node: ReactNode): ReactElement | null => {
      if (Array.isArray(node)) {
        for (const child of node) {
          const found = findCancel(child);
          if (found) return found;
        }
        return null;
      }
      if (!isValidElement(node)) return null;
      const props = node.props as { children?: ReactNode; type?: string };
      if (node.type === "button" && props.children === deleteCopy.en.cancel) return node;
      return findCancel(props.children);
    };
    const cancel = findCancel(element);
    expect(cancel).not.toBeNull();
    (cancel!.props as { onClick: () => void }).onClick();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it.each(["en", "hi", "kn", "mr"] as const)("provides all translated delete dialog messages in %s", (language) => {
    const copy = deleteCopy[language];
    expect(Object.values(copy).every((text) => text.trim().length > 0)).toBe(true);
    const html = renderToStaticMarkup(<ComplaintDeleteDialog report={report} copy={copy} busy={false} error={true} onCancel={() => undefined} onConfirm={() => undefined} />);
    const loadingHtml = renderToStaticMarkup(<ComplaintDeleteDialog report={report} copy={copy} busy={true} error={false} onCancel={() => undefined} onConfirm={() => undefined} />);
    expect(html).toContain(copy.error);
    expect(html).toContain(copy.confirm);
    expect(loadingHtml).toContain(copy.loading);
  });
});
