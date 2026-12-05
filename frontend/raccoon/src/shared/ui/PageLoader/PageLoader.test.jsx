import { act, render, screen } from "@testing-library/react";
import PageLoader, { LOADER_DELAY_MS } from "./PageLoader";

describe("PageLoader", () => {
  it("ما يظهر لو التحميل سريع، ويظهر بعد التأخير", () => {
    vi.useFakeTimers();
    render(<PageLoader />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(LOADER_DELAY_MS + 10));
    expect(screen.getByRole("status")).toBeInTheDocument();
    vi.useRealTimers();
  });
});
