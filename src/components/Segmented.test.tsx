import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Segmented } from "./Segmented";

const OPTIONS = [
  { value: "auto", label: "Not sure" },
  { value: "rent", label: "Rent" },
  { value: "loan", label: "Loan" },
] as const;

describe("Segmented", () => {
  it("supports radiogroup semantics and keyboard arrow navigation", () => {
    const onChange = vi.fn();
    render(<Segmented label="Document type" value="auto" options={OPTIONS} onChange={onChange} />);

    const group = screen.getByRole("radiogroup", { name: "Document type" });
    expect(group).toBeInTheDocument();

    const autoBtn = screen.getByRole("radio", { name: "Not sure" });
    const rentBtn = screen.getByRole("radio", { name: "Rent" });
    const loanBtn = screen.getByRole("radio", { name: "Loan" });

    expect(autoBtn).toHaveAttribute("aria-checked", "true");
    expect(autoBtn).toHaveAttribute("tabindex", "0");
    expect(rentBtn).toHaveAttribute("tabindex", "-1");

    fireEvent.keyDown(autoBtn, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("rent");

    fireEvent.keyDown(autoBtn, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenCalledWith("loan");

    fireEvent.keyDown(rentBtn, { key: "End" });
    expect(onChange).toHaveBeenCalledWith("loan");

    fireEvent.keyDown(loanBtn, { key: "Home" });
    expect(onChange).toHaveBeenCalledWith("auto");
  });

  it("renders bar variant and respects disabled state", () => {
    const onChange = vi.fn();
    render(
      <Segmented
        variant="bar"
        label="Language"
        value="rent"
        options={OPTIONS}
        disabled
        onChange={onChange}
      />,
    );

    const loanBtn = screen.getByRole("radio", { name: "Loan" });
    expect(loanBtn).toBeDisabled();
    fireEvent.keyDown(loanBtn, { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
  });
});
