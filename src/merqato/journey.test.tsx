import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { WorkspaceProvider } from "./WorkspaceContext";
import GuestPage from "./pages/GuestPage";
import DashboardPage from "./pages/DashboardPage";
import OnboardingPage from "./pages/OnboardingPage";

describe("MerQato One guest-to-owner journey", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    window.history.replaceState({}, "", "/g/cayo-coco-island-glamping?demo=1");
  });

  it("places a guest order, shows it to the owner, and keeps manual payment pending", async () => {
    render(<MemoryRouter initialEntries={["/g/cayo-coco-island-glamping?demo=1"]}>
      <WorkspaceProvider>
        <Link to="/dashboard?demo=1">Owner dashboard</Link>
        <Routes>
          <Route path="/g/:slug/*" element={<GuestPage />} />
          <Route path="/dashboard/*" element={<DashboardPage />} />
        </Routes>
      </WorkspaceProvider>
    </MemoryRouter>);

    expect(await screen.findByRole("heading", { name: "Cayo Coco - Island Glamping" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Menu & Order/ }));
    expect(await screen.findByRole("heading", { name: "Menu & Order" })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Add Eggcellent Morning to order" }));
    expect(await screen.findByRole("dialog", { name: "Your order" })).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Name for the order"), { target: { value: "Journey Guest" } });
    fireEvent.change(screen.getByPlaceholderText("+63…"), { target: { value: "+63 900 000 0000" } });
    fireEvent.click(screen.getByRole("button", { name: /Place order request/ }));

    const confirmation = await screen.findByText((_, element) => element?.tagName === "P" && /Your order .* is with the business/.test(element.textContent || ""));
    const reference = confirmation.textContent?.match(/MQ-[A-Z0-9]+/)?.[0];
    expect(reference).toBeTruthy();
    expect(confirmation.textContent).toContain("It has not been marked as paid");
    const payLink = screen.getByRole("link", { name: /Open payment options/ }).getAttribute("href") || "";
    expect(payLink).toContain(`order=${encodeURIComponent(reference!)}`);
    expect(payLink).toMatch(/amount=\d+/);

    fireEvent.click(screen.getByRole("link", { name: "Owner dashboard" }));
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /^Orders/ }));
    const orderCell = await screen.findByText(reference!);
    const row = orderCell.closest(".mq-data-table__row");
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getAllByText("pending").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: `View ${reference}` }));
    fireEvent.change(await screen.findByPlaceholderText("e.g. GCash transaction ID"), { target: { value: "MANUAL-REFERENCE-123" } });
    fireEvent.click(screen.getByRole("button", { name: /Send for verification/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const updatedRow = screen.getByText(reference!).closest(".mq-data-table__row") as HTMLElement;
    expect(within(updatedRow).getByText("pending verification")).toBeInTheDocument();
    expect(within(updatedRow).queryByText("paid")).not.toBeInTheDocument();
  }, 15000);

  it("onboards and publishes a business, then records an NFC scan and booking for its owner", async () => {
    window.history.replaceState({}, "", "/onboarding?demo=1");
    render(<MemoryRouter initialEntries={["/onboarding?demo=1"]}>
      <WorkspaceProvider>
        <Link to="/dashboard?demo=1">Owner dashboard</Link>
        <Link to="/g/journey-resort?demo=1&tag=front-desk&source=nfc">Tagged guest</Link>
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/dashboard/*" element={<DashboardPage />} />
          <Route path="/g/:slug/*" element={<GuestPage />} />
        </Routes>
      </WorkspaceProvider>
    </MemoryRouter>);

    fireEvent.change(await screen.findByPlaceholderText("e.g. The Island Escape"), { target: { value: "Journey Resort" } });
    fireEvent.change(screen.getByPlaceholderText("you@business.com"), { target: { value: "owner@journey.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Create business" }));
    expect(await screen.findByRole("heading", { name: "Your digital home is ready." })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Open owner dashboard/ }));
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Publish business" }));
    expect(await screen.findByRole("button", { name: "Unpublish" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "QR & NFC" }));
    fireEvent.click((await screen.findAllByRole("button", { name: "Add display" }))[0]);
    fireEvent.change(screen.getByLabelText("Display name"), { target: { value: "Front desk" } });
    fireEvent.change(screen.getByLabelText("Location"), { target: { value: "Main reception" } });
    fireEvent.change(screen.getByLabelText("Tag key"), { target: { value: "front-desk" } });
    fireEvent.click(screen.getByRole("button", { name: "Save display" }));
    expect(await screen.findByText("Front desk")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Tagged guest" }));
    expect(await screen.findByRole("heading", { name: "Journey Resort" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Guest Services/ }));
    expect(await screen.findByRole("heading", { name: "Book a Service" })).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Full name"), { target: { value: "Journey Guest" } });
    fireEvent.change(screen.getByPlaceholderText("+63…"), { target: { value: "+63 900 000 0000" } });
    fireEvent.click(screen.getByRole("button", { name: "Send booking request" }));
    expect(await screen.findByText("REQUEST RECEIVED")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Owner dashboard" }));
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Bookings" }));
    expect(await screen.findByText(/Journey Guest/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Reports" }));
    expect(await screen.findByText("NFC tap")).toBeInTheDocument();
  }, 15000);
});
