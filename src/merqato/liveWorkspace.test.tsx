import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createDemoData } from "./demo";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";

vi.mock("./buildMode", () => ({ BUILD_OPEN_ACCESS: false }));

function WorkspaceState() {
  const { state, data } = useWorkspace();
  return <output>{state}:{data.business?.name || "none"}</output>;
}

describe("MerQato live workspace loading", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not refetch when the first workspace response arrives", async () => {
    sessionStorage.clear();
    localStorage.clear();
    window.history.replaceState({}, "", "/dashboard");

    const data = createDemoData();
    data.business = { ...data.business!, id: "live-business", slug: "live-business", name: "Live Business" };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data, authenticated: true, businesses: [data.business] }),
    } as unknown as Response);
    vi.stubGlobal("fetch", fetchMock);

    render(<MemoryRouter initialEntries={["/dashboard"]}>
      <WorkspaceProvider><WorkspaceState /></WorkspaceProvider>
    </MemoryRouter>);

    expect(await screen.findByText("ready:Live Business")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/owner");
  });
});
