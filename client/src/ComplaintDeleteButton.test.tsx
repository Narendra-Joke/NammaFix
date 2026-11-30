import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ComplaintDeleteButton from "./ComplaintDeleteButton.js";
import type { ComplaintReport } from "@nammafix/shared";

const report: ComplaintReport = {
  referenceId: "NMF-20261130-ABCDE",
  description: "Garbage is piling up near Jayanagar.",
  category: "garbage",
  location: "Jayanagar",
  urgency: "medium",
  createdAt: "2026-11-30T08:00:00.000Z",
  status: "saved_locally"
};

const baseProps = { label: "Delete", loadingLabel: "Deleting…", busy: false, onDelete: vi.fn() };

describe("complaint detail delete action", () => {
  it("is absent for a new complaint and appears for an existing report", () => {
    expect(renderToStaticMarkup(<ComplaintDeleteButton {...baseProps} report={null} />)).toBe("");
    const html = renderToStaticMarkup(<ComplaintDeleteButton {...baseProps} report={report} />);
    expect(html).toContain("Delete</button>");
    expect(html).toContain(report.referenceId);
  });

  it("requests deletion for the existing report and shows a disabled loading state", () => {
    const onDelete = vi.fn();
    const element = ComplaintDeleteButton({ ...baseProps, onDelete, report, busy: true });
    const props = element?.props as { onClick: () => void; disabled: boolean; children: string };
    expect(props.disabled).toBe(true);
    expect(props.children).toBe("Deleting…");
    props.onClick();
    expect(onDelete).toHaveBeenCalledWith(report);
  });
});
