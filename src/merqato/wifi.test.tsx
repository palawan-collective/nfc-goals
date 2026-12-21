import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { WorkspaceProvider } from "./WorkspaceContext";
import GuestPage, { wifiJoinUri } from "./pages/GuestPage";

function renderWifi() {
  return render(
    <MemoryRouter initialEntries={["/g/cayo-coco-island-glamping/wifi?demo=1"]}>
      <WorkspaceProvider>
        <Routes>
          <Route path="/g/:slug/*" element={<GuestPage />} />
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
    window.history.replaceState({}, "", "/g/cayo-coco-island-glamping/wifi?demo=1");
  });

  it("shows the network, the real password, copy actions and a join QR", async () => {
    const { container } = renderWifi();

    expect(await screen.findByRole("heading", { name: "Guest Wi-Fi", level: 2 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Guest Wi-Fi", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("Cayo Coco Starlink")).toBeInTheDocument();
    expect(screen.getByText("IslandEscape2026!")).toBeInTheDocument();
    expect(screen.queryByText("Ask reception")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy network name" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy password" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Copy & connect/ })).toBeInTheDocument();
    expect(screen.getByText("One tap copies both details")).toBeInTheDocument();
    expect(screen.getByText("Scan to connect directly")).toBeInTheDocument();
    expect(screen.getByText("Point your camera at the code to join Cayo Coco Starlink without typing.")).toBeInTheDocument();
    expect(container.querySelector(".mq-wifi-qr__code svg")).not.toBeNull();
    expect(screen.getByText("Starlink Wi-Fi is available resort-wide.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Contact reception/ })).toHaveAttribute("href", "/g/cayo-coco-island-glamping/contact?demo=1");
    expect(screen.getByRole("link", { name: /Resort map/ })).toHaveAttribute("href", expect.stringContaining("google.com/maps"));
    expect(screen.getByText(/No login page and no reception visit needed/)).toBeInTheDocument();
  });

  it("copies the password on its own and both details from the one-tap button", async () => {
    renderWifi();
    await screen.findByRole("heading", { name: "Guest Wi-Fi", level: 2 });

    fireEvent.click(screen.getByRole("button", { name: "Copy password" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("IslandEscape2026!"));

    writeText.mockClear();
    fireEvent.click(screen.getByRole("button", { name: /Copy & connect/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Network: Cayo Coco Starlink\nPassword: IslandEscape2026!"));
  });

  it("builds a WPA join payload that escapes reserved characters", () => {
    expect(wifiJoinUri("Cayo Coco Starlink", "IslandEscape2026!")).toBe("WIFI:T:WPA;S:Cayo Coco Starlink;P:IslandEscape2026!;;");
    expect(wifiJoinUri("Cafe;Guest", 'pa:ss"word')).toBe('WIFI:T:WPA;S:Cafe\\;Guest;P:pa\\:ss\\"word;;');
  });
});
