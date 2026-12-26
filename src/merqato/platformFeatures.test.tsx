import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PlatformFeatures from "./components/PlatformFeatures";

const featureImages = [
  ["Menus, products and services with instant scan-to-order, live availability and real-time updates", "/images/merqato/features/watermarked_img_5320062354105380457.jpg"],
  ["Orders and bookings with instant scan-to-order, service and tour booking, and live status tracking", "/images/merqato/features/orders-bookings-supplied.jpeg"],
  ["Flexible payments with contactless checkout, local and international options, and secure direct settlements", "/images/merqato/features/payments-supplied.jpeg"],
  ["Guest Wi-Fi portal with one-tap connection, lead capture and seamless marketing", "/images/merqato/features/watermarked_img_163704878090695304.jpg"],
  ["VIP loyalty card with digital stamps, NFC tap-to-stamp and tiered rewards", "/images/merqato/features/watermarked_img_15024369847298903665.jpg"],
  ["Google Reviews Booster with instant five-star prompts, quick tags and direct submission", "/images/merqato/features/watermarked_img_4489660345266873284.jpg"],
] as const;

function renderFeatures() {
  return render(<MemoryRouter><PlatformFeatures /></MemoryRouter>);
}

describe("reference platform features", () => {
  it("shows all six supplied images directly with the correct Orders and Payments assets", () => {
    renderFeatures();

    expect(screen.getAllByRole("img")).toHaveLength(6);
    for (const [alt, src] of featureImages) {
      const image = screen.getByAltText(alt);
      expect(image).toHaveAttribute("src", src);
      expect(image).toHaveClass("aspect-[4/3]", "object-contain");
    }
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the unchanged Orders image in a popup and zooms and resets it", async () => {
    renderFeatures();

    fireEvent.click(screen.getByRole("button", { name: "Open Orders & bookings zoomable preview" }));
    const dialog = await screen.findByRole("dialog", { name: "Orders & bookings" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/images/merqato/features/orders-bookings-supplied.jpeg");
    expect(within(dialog).getByRole("img")).toHaveClass("mq-feature-zoom-image");
    expect(screen.getByText("Tap the image to zoom in")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zoom in" })).toHaveTextContent("Zoom in");
    expect(screen.getByText("100%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Zoom in image" }));
    expect(screen.getByText("200%")).toBeInTheDocument();
    expect(screen.getByTestId("feature-zoom-canvas")).toHaveStyle({ width: "200%" });
    expect(screen.getByText("Tap the image to zoom out")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Zoom out image" }));
    expect(screen.getByText("100%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(screen.getByText("150%")).toBeInTheDocument();
    expect(screen.getByTestId("feature-zoom-canvas")).toHaveStyle({ width: "150%" });
    fireEvent.click(screen.getByRole("button", { name: "Reset zoom" }));
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("uses the Payments image and supports Prev/Next navigation and X closing", async () => {
    renderFeatures();

    fireEvent.click(screen.getByRole("button", { name: "Open Flexible payments zoomable preview" }));
    let dialog = await screen.findByRole("dialog", { name: "Flexible payments" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/images/merqato/features/payments-supplied.jpeg");

    fireEvent.click(screen.getByRole("button", { name: "Next feature" }));
    dialog = await screen.findByRole("dialog", { name: "Guest Wi-Fi" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/images/merqato/features/watermarked_img_163704878090695304.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Previous feature" }));
    dialog = await screen.findByRole("dialog", { name: "Flexible payments" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/images/merqato/features/payments-supplied.jpeg");

    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes with Escape and the backdrop and retains the responsive banner", async () => {
    renderFeatures();

    fireEvent.click(screen.getByRole("button", { name: "Open Menus, products & services zoomable preview" }));
    await screen.findByRole("dialog");
    fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Open Review us on Google zoomable preview" }));
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByTestId("feature-preview-backdrop"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    expect(document.querySelector(".mq-reference-grid")).toHaveClass("grid-cols-1", "sm:grid-cols-2", "lg:grid-cols-3");
    expect(screen.getByText("One code. One permanent address.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See how it works" })).toBeInTheDocument();
  });
});
