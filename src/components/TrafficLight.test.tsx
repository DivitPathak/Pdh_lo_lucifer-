import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrafficLight } from "./TrafficLight";

describe("TrafficLight", () => {
  it("marks decorative container aria-hidden and dims inactive lights", () => {
    const { container } = render(<TrafficLight active="red" />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveAttribute("aria-hidden", "true");

    const lights = wrapper.querySelectorAll("span");
    expect(lights).toHaveLength(3);
    expect(lights[0]).not.toHaveClass("opacity-20");
    expect(lights[1]).toHaveClass("opacity-20");
    expect(lights[2]).toHaveClass("opacity-20");
  });

  it("applies staggered blink animation when blinking", () => {
    const { container } = render(<TrafficLight blinking />);
    const lights = container.querySelectorAll("span");
    expect(lights[0]).toHaveClass("animate-blink-light");
    expect(lights[1]).toHaveStyle({ animationDelay: "0.35s" });
    expect(lights[2]).toHaveStyle({ animationDelay: "0.7s" });
  });
});
