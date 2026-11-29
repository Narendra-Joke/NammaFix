import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import App from "./App.js";

describe("application authentication gate", () => {
  it("does not render the complaint application before the session check completes", () => {
    const markup = renderToStaticMarkup(<App />);
    expect(markup).toContain("Checking your session");
    expect(markup).not.toContain("What is happening?");
    expect(markup).not.toContain("Complaint history");
    expect(markup).not.toContain("<textarea");
  });
});
