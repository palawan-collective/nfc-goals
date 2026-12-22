import { fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { WorkspaceProvider } from "./WorkspaceContext";
import { createDemoData } from "./demo";
import OnboardingPage from "./pages/OnboardingPage";
import DashboardPage from "./pages/DashboardPage";
import GuestPage from "./pages/GuestPage";

function renderOnboarding() {
  return render(<MemoryRouter initialEntries={["/onboarding?demo=1"]}>
    <WorkspaceProvider>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/dashboard/*" element={<><DashboardPage /><Link to="/onboarding?demo=1">Create another</Link></>} />
      </Routes>
    </WorkspaceProvider>
  </MemoryRouter>);
}

describe("MerQato multi-business onboarding", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    window.history.replaceState({}, "", "/onboarding?demo=1");
  });

  it("keeps separate demo workspaces and switches between them", async () => {
    renderOnboarding();
    fireEvent.change(await screen.findByPlaceholderText("e.g. The Island Escape"), { target: { value: "First Resort" } });
    fireEvent.change(screen.getByPlaceholderText("you@business.com"), { target: { value: "owner@multi.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Create business" }));
    expect(await screen.findByRole("heading", { name: "Your digital home is ready." })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Open owner dashboard/ }));
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getAllByText("First Resort").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("link", { name: "Create another" }));
    fireEvent.change(await screen.findByPlaceholderText("e.g. The Island Escape"), { target: { value: "Second Cafe" } });
    fireEvent.change(screen.getByPlaceholderText("you@business.com"), { target: { value: "owner@multi.test" } });
    fireEvent.click(screen.getByRole("button", { name: /Cafés/ }));
    fireEvent.click(screen.getByRole("button", { name: "Create business" }));
    expect(await screen.findByRole("heading", { name: "Your digital home is ready." })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Open owner dashboard/ }));
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getAllByText("Second Cafe").length).toBeGreaterThan(0);

    const switcher = screen.getByLabelText("Switch business") as HTMLSelectElement;
    const first = Array.from(switcher.options).find((option) => option.text === "First Resort");
    const second = Array.from(switcher.options).find((option) => option.text === "Second Cafe");
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    fireEvent.change(switcher, { target: { value: first!.value } });
    expect((await screen.findAllByText("First Resort")).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText("Switch business"), { target: { value: second!.value } });
    expect((await screen.findAllByText("Second Cafe")).length).toBeGreaterThan(0);
  }, 15000);

  it("opens the business a guest address names, without another business's details", async () => {
    const seed = createDemoData();
    const cafe = {
      ...seed,
      business: { ...seed.business!, id: "kape", slug: "kape-corner", name: "Kape Corner", wifiName: "Kape Guest", wifiPassword: "kape-pass", features: ["wifi"], logoUrl: "", googleMapsUrl: "" },
      loyalty: [], promotions: [],
    };
    const open = (address: string) => {
      // Kape Corner is the business that was last open in this browser.
      localStorage.setItem("merqato-one-demo-v2", JSON.stringify(cafe));
      return render(<MemoryRouter initialEntries={[address]}><WorkspaceProvider><Routes><Route path="/g/:slug/*" element={<GuestPage />} /></Routes></WorkspaceProvider></MemoryRouter>);
    };

    const cafeWifi = open("/g/kape-corner/wifi?demo=1");
    expect(await screen.findByText("kape-pass")).toBeInTheDocument();
    expect(cafeWifi.container.textContent).not.toMatch(/Cayo Coco|Starlink|resort/i);
    expect(cafeWifi.container.innerHTML).not.toMatch(/cayo-coco/i);
    cafeWifi.unmount();

    const cayoWifi = open("/g/cayo-coco-island-glamping/wifi?demo=1");
    expect(await screen.findByText("Cayo Coco Starlink")).toBeInTheDocument();
    expect(screen.queryByText("kape-pass")).not.toBeInTheDocument();
    cayoWifi.unmount();

    open("/g/no-such-place?demo=1");
    expect(await screen.findByRole("heading", { name: "This destination isn’t available" })).toBeInTheDocument();
  });

  it("keeps demo staff invitations browser-local", async () => {
    window.history.replaceState({}, "", "/dashboard/staff?demo=1");
    render(<MemoryRouter initialEntries={["/dashboard/staff?demo=1"]}><WorkspaceProvider><DashboardPage /></WorkspaceProvider></MemoryRouter>);

    fireEvent.change(await screen.findByLabelText("Full name"), { target: { value: "Invited Staff" } });
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "staff@multi.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Save invitation" }));

    expect(await screen.findByText("Invited Staff")).toBeInTheDocument();
    expect(screen.queryByLabelText("Invitation link")).not.toBeInTheDocument();
  });

  it("restores a non-sensitive onboarding draft after a remount", async () => {
    const firstRender = renderOnboarding();
    fireEvent.change(await screen.findByPlaceholderText("e.g. The Island Escape"), { target: { value: "Draft Resort" } });
    fireEvent.change(screen.getByPlaceholderText("you@business.com"), { target: { value: "draft@multi.test" } });
    firstRender.unmount();

    renderOnboarding();
    expect(await screen.findByPlaceholderText("e.g. The Island Escape")).toHaveValue("Draft Resort");
    expect(screen.getByPlaceholderText("you@business.com")).toHaveValue("draft@multi.test");
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  });
});
