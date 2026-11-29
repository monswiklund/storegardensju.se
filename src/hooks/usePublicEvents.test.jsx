import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SNAPSHOT } from "../test/cmsScheduleFixture.js";

vi.mock("../data/cmsContent.generated.js", async () => ({ default: (await import("../test/cmsScheduleFixture.js")).SNAPSHOT }));

describe("usePublicEvents", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the build's events at first render, without a loading state, and keeps them when the live read fails", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 502, json: async () => ({}) }));
    const { default: usePublicEvents } = await import("./usePublicEvents.js");

    const { result } = renderHook(() => usePublicEvents());

    expect(result.current.loading).toBe(false);
    const shown = result.current.upcomingEvents.length + result.current.pastEvents.length;
    expect(shown).toBeGreaterThan(0);
    await waitFor(() => expect(result.current.error).toBe(""));
    expect(result.current.upcomingEvents.length + result.current.pastEvents.length).toBe(shown);
    expect(SNAPSHOT.events.length).toBeGreaterThan(0);
  });
});
