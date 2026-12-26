import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { WorkspaceProvider } from "./WorkspaceContext";
import { createDemoData } from "./demo";
import DashboardPage from "./pages/DashboardPage";
import GuestPage from "./pages/GuestPage";
import { wifiJoinUri } from "./utils";

function renderPage(address: string) {
  window.history.replaceState({}, "", address);
  return render(
    <MemoryRouter initialEntries={[address]}>
      <WorkspaceProvider>
        <Routes>
          <Route path="/g/:slug/*" element={<GuestPage />} />
          <Route path="/dashboard/*" element={<DashboardPage />} />
        </Routes>
      </WorkspaceProvider>
    </MemoryRouter>,
  );
}

describe("Cayo Coco guest Wi-Fi", () => {
  const writeText = vi.fn(() => Promise.resolve());

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    writeText.mockClear();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  });

  it("shows the network, the real password, copy buttons and a code to scan", async () => {
    const { container } = renderPage("/g/cayo-coco-island-glamping/wifi?demo=1");

    expect(await screen.findByRole("heading", { name: "Guest Wi-Fi", level: 2 })).toBeInTheDocument();
    expect(screen.getByText("Cayo Coco Starlink")).toBeInTheDocument();
    expect(screen.getByText("IslandEscape2026!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy network name" })).toBeInTheDocument();
    expect(container.querySelector(".mq-wifi-scan__code svg")).not.toBeNull();
    expect(screen.getByText("High-speed Starlink Wi-Fi active resort-wide")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Speed Test" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Resort Map" })).toHaveAttribute("href", expect.stringContaining("google.com/maps"));
    expect(screen.queryByText(/ask reception|contact reception/i)).not.toBeInTheDocument();
  });

  it("copies only the password, ready to paste, and says what to do next", async () => {
    renderPage("/g/cayo-coco-island-glamping/wifi?demo=1");
    fireEvent.click(await screen.findByRole("button", { name: /Connect now/ }));
    expect(await screen.findByText("Now open your Wi-Fi settings, choose Cayo Coco Starlink and paste it.")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("IslandEscape2026!");
  });

  it("leaves Wi-Fi out while a password is missing, instead of sending guests to ask for it", async () => {
    const data = createDemoData();
    localStorage.setItem("merqato-one-demo-v3", JSON.stringify({ ...data, business: { ...data.business!, wifiPassword: "" } }));

    const home = renderPage("/g/cayo-coco-island-glamping?demo=1");
    expect(await screen.findByRole("link", { name: /Contact Reception/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Guest Wi-Fi/ })).not.toBeInTheDocument();
    home.unmount();
    renderPage("/g/cayo-coco-island-glamping/wifi?demo=1");
    expect(await screen.findByText("Not available right now")).toBeInTheDocument();
    expect(screen.queryByText(/ask reception/i)).not.toBeInTheDocument();
  });

  it("shows the owner what guests see while typing", async () => {
    renderPage("/dashboard/wifi?demo=1");
    const password = await screen.findByLabelText("Password");
    fireEvent.change(password, { target: { value: "NewSeason2027" } });
    expect(screen.getByText("NewSeason2027")).toBeInTheDocument();
    fireEvent.change(password, { target: { value: "" } });
    expect(screen.getByText("Guests see Wi-Fi once it has a name and a password.")).toBeInTheDocument();
  });

  it("builds a WPA join payload that escapes reserved characters", () => {
    expect(wifiJoinUri("Cayo Coco Starlink", "IslandEscape2026!")).toBe("WIFI:T:WPA;S:Cayo Coco Starlink;P:IslandEscape2026!;;");
    expect(wifiJoinUri("Cafe;Guest", 'pa:ss"word')).toBe('WIFI:T:WPA;S:Cafe\\;Guest;P:pa\\:ss\\"word;;');
  });
});
