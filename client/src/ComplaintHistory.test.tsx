import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ComplaintReport } from "@nammafix/shared";
import ComplaintHistory from "./ComplaintHistory.js";
import { historyCopy } from "./historyCopy.js";
import ComplaintDeleteButton from "./ComplaintDeleteButton.js";
import { deleteCopy } from "./deleteCopy.js";

const categories = { pothole: "Pothole", garbage: "Garbage", streetlight: "Streetlight", water: "Water", drainage: "Drainage", road_damage: "Road damage", other: "Other" };
const urgencies = { low: "Low", medium: "Medium", high: "High" };
const labels = { category: "Category", location: "Location", urgency: "Urgency" };
const baseProps = { language: "en" as const, labels, categories, urgencies, onRetry: () => undefined, onEdit: () => undefined, onDelete: () => undefined };

const reports: ComplaintReport[] = [
  { referenceId: "NMF-20261129-AAAAA", description: "Garbage near Jayanagar", category: "garbage", location: "Jayanagar", urgency: "medium", createdAt: "2026-11-29T10:15:00.000Z", status: "saved_locally" },
  { referenceId: "NMF-20261129-BBBBB", description: "A pothole near Whitefield", category: "pothole", location: "Whitefield", urgency: "high", createdAt: "2026-11-29T11:15:00.000Z", status: "saved_locally" }
];

describe("complaint history display", () => {
  it("renders multiple saved reports with IDs, descriptions, statuses, and expandable details", () => {
    const html = renderToStaticMarkup(<ComplaintHistory {...baseProps} reports={reports} loadState="loaded" />);
    expect(html).toContain("NMF-20261129-AAAAA");
    expect(html).toContain("NMF-20261129-BBBBB");
    expect(html).toContain("Garbage near Jayanagar");
    expect(html).toContain("A pothole near Whitefield");
    expect(html.match(/Saved in NammaFix demo/g)).toHaveLength(2);
    expect(html.match(/history-delete-button/g)).toHaveLength(2);
    expect(html).toContain("Complaint history loaded.");
    expect(html).toContain("<details>");
    expect(html).toContain("Jayanagar");
    expect(html).toContain("Whitefield");
  });

  it("renders one edit action per saved report and opens the selected report", () => {
    const onEdit = vi.fn();
    const tree = ComplaintHistory({ ...baseProps, onEdit, reports, loadState: "loaded" });
    const findButtons = (node: ReactNode): ReactElement[] => {
      if (Array.isArray(node)) return node.flatMap(findButtons);
      if (!isValidElement(node)) return [];
      const props = node.props as { className?: string; children?: ReactNode; onClick?: (event: unknown) => void };
      const own = node.type === "button" && props.className?.includes("history-edit-button") ? [node] : [];
      return [...own, ...findButtons(props.children)];
    };
    const buttons = findButtons(tree);
    expect(buttons).toHaveLength(reports.length);
    const second = buttons[1]!.props as { onClick: (event: unknown) => void };
    second.onClick({});
    expect(onEdit).toHaveBeenCalledWith(reports[1]);
  });

  it("passes the correct history complaint to its delete action", () => {
    const onDelete = vi.fn();
    const tree = ComplaintHistory({ ...baseProps, onDelete, reports, loadState: "loaded" });
    const findDeleteButtons = (node: ReactNode): ReactElement[] => {
      if (Array.isArray(node)) return node.flatMap(findDeleteButtons);
      if (!isValidElement(node)) return [];
      const own = node.type === ComplaintDeleteButton ? [node] : [];
      return [...own, ...findDeleteButtons((node.props as { children?: ReactNode }).children)];
    };
    const buttons = findDeleteButtons(tree);
    expect(buttons).toHaveLength(reports.length);
    const props = buttons[1]!.props as Parameters<typeof ComplaintDeleteButton>[0];
    const button = ComplaintDeleteButton(props) as ReactElement;
    (button.props as { onClick: () => void }).onClick();
    expect(onDelete).toHaveBeenCalledWith(reports[1]);
  });

  it.each(["en", "hi", "kn", "mr"] as const)("shows the translated delete action in %s", (language) => {
    const html = renderToStaticMarkup(<ComplaintHistory {...baseProps} language={language} reports={[reports[0]!]} loadState="loaded" />);
    expect(html).toContain(deleteCopy[language].button);
    expect(html).toContain(`aria-label="${deleteCopy[language].button} ${reports[0]!.referenceId}"`);
  });

  it.each(["en", "hi", "kn", "mr"] as const)("renders the translated edit action in %s", (language) => {
    const html = renderToStaticMarkup(<ComplaintHistory {...baseProps} language={language} reports={[reports[0]!]} loadState="loaded" />);
    expect(html).toContain(`>${historyCopy[language].edit}</button>`);
    expect(html).toContain(`aria-label="${historyCopy[language].edit} ${reports[0]!.referenceId}"`);
  });

  it("shows loading without showing an empty state before the request completes", () => {
    const html = renderToStaticMarkup(<ComplaintHistory {...baseProps} reports={[]} loadState="loading" />);
    expect(html).toContain("Loading complaint history");
    expect(html).not.toContain("No complaints are available");
    expect(html).not.toContain("<ol");
  });

  it("shows a retry action when database history fails to load", () => {
    const html = renderToStaticMarkup(<ComplaintHistory {...baseProps} reports={[]} loadState="failed" />);
    expect(html).toContain("Check your connection and try again.");
    expect(html).toContain("Retry loading history");
    expect(html).not.toContain("No complaints are available");
  });

  it("shows the empty state after a successful empty database response", () => {
    const html = renderToStaticMarkup(<ComplaintHistory {...baseProps} reports={[]} loadState="loaded" />);
    expect(html).toContain("Complaint history loaded.");
    expect(html).toContain("No complaints are available in the demo database yet.");
    expect(html).not.toContain("<ol");
  });
});
