import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./button.js";

describe("Button", () => {
  it("forwards accessible button attributes", () => {
    render(<Button aria-label="Check foundation">Check</Button>);

    expect(
      screen.getByRole("button", { name: "Check foundation" })
    ).toBeTruthy();
  });
});
