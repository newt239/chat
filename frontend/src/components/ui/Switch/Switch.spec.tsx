import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vite-plus/test";

import { Switch } from "./Switch";

describe("Switch", () => {
  test("押すとオンになり、状態を通知する", async () => {
    const onChange = vi.fn<(isSelected: boolean) => void>();
    render(<Switch onChange={onChange}>コンパクト表示</Switch>);

    const toggle = screen.getByRole("switch", { name: "コンパクト表示" });
    expect(toggle).not.toBeChecked();

    await userEvent.click(toggle);

    expect(toggle).toBeChecked();
    expect(onChange).toHaveBeenCalledWith(true);
  });

  test("オンのときだけ name がフォームの値に載る", () => {
    const { container } = render(
      <form>
        <Switch name="on" defaultSelected>
          on
        </Switch>
        <Switch name="off">off</Switch>
      </form>,
    );
    const data = new FormData(container.querySelector("form") ?? undefined);
    expect(data.has("on")).toBe(true);
    expect(data.has("off")).toBe(false);
  });
});
