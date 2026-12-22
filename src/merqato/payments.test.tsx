import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { WorkspaceProvider } from "./WorkspaceContext";
import DashboardPage from "./pages/DashboardPage";
import GuestPage from "./pages/GuestPage";
import OnboardingPage from "./pages/OnboardingPage";
import PaymentMethodsEditor from "./components/PaymentMethodsEditor";
import type { PaymentMethod } from "./types";
import {
  createPaymentMethod,
  isPaymentMethodConfigured,
  isPaymentMethodVisible,
  paymentChoices,
  paymentMethodErrors,
} from "./payments";

describe("MerQato payment destination setup", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    window.history.replaceState({}, "", "/onboarding?demo=1");
  });

  it("keeps incomplete methods hidden and validates each destination type", () => {
    const gcash = createPaymentMethod("gcash", "gcash-test");
    gcash.enabled = true;
    expect(isPaymentMethodConfigured(gcash)).toBe(false);
    expect(isPaymentMethodVisible(gcash)).toBe(false);
    expect(paymentMethodErrors([gcash]).join(" ")).toContain("GCash needs a complete payment destination");

    gcash.accountName = "Placeholder Resort";
    gcash.accountNumber = "+63 900 111 2222";
    expect(isPaymentMethodConfigured(gcash)).toBe(true);
    expect(isPaymentMethodVisible(gcash)).toBe(false); // configured flag is assigned on save
    gcash.configured = true;
    expect(isPaymentMethodVisible(gcash)).toBe(true);
    expect(paymentMethodErrors([gcash])).toEqual([]);

    const bank = createPaymentMethod("bank", "bank-test");
    bank.enabled = true;
    bank.accountName = "Placeholder Resort";
    bank.accountNumber = "1234 5678 9012";
    expect(isPaymentMethodConfigured(bank)).toBe(false);
    bank.bankName = "Demo Bank";
    expect(isPaymentMethodConfigured(bank)).toBe(true);

    const qrph = createPaymentMethod("qrph", "qrph-test");
    qrph.enabled = true;
    qrph.accountName = "Placeholder Resort";
    expect(isPaymentMethodConfigured(qrph)).toBe(false);
    qrph.qrCodeUrl = "https://example.com/qrph.png";
    expect(isPaymentMethodConfigured(qrph)).toBe(true);
  });

  it("accepts guest instructions as setup and lists one cash choice first", () => {
    const paypal = { ...createPaymentMethod("custom", "paypal-test"), name: "PayPal", enabled: true, instructions: "Ask reception for a PayPal request." };
    expect(isPaymentMethodConfigured(paypal)).toBe(true);
    expect(paymentMethodErrors([paypal])).toEqual([]);

    const gcash = createPaymentMethod("gcash", "gcash-choice");
    const cash = { ...createPaymentMethod("custom", "cash-choice"), name: "Cash at the resort" };
    expect(paymentChoices([gcash], "Pay in person")).toEqual(["Pay in person", "GCash"]);
    expect(paymentChoices([gcash, cash], "Pay in person")).toEqual(["Cash at the resort", "GCash"]);
  });

  function PlaceholderEditorHarness() {
    const [methods, setMethods] = useState<PaymentMethod[]>(() => {
      const method = createPaymentMethod("gcash", "gcash-placeholder");
      return [{
        ...method,
        enabled: true,
        isPlaceholder: true,
        accountName: "Demo Resort",
        accountNumber: "+63 900 000 0000",
        instructions: "Demo payment instructions.",
      }];
    });
    return <PaymentMethodsEditor methods={methods} onChange={setMethods} />;
  }

  it("labels demo placeholders and clears them before real details are entered", () => {
    render(<PlaceholderEditorHarness />);
    expect(screen.getAllByText("Demo placeholder").length).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Clear GCash placeholders" }));
    expect(screen.getByLabelText("GCash registered account name")).toHaveValue("");
    expect(screen.getByLabelText("GCash mobile number")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Enable GCash" })).toBeInTheDocument();
  });

  it("creates a workspace before payment setup and shows only enabled methods to guests", async () => {
    render(<MemoryRouter initialEntries={["/onboarding?demo=1"]}>
      <WorkspaceProvider>
        <Link to="/g/payment-resort?demo=1">Open guest hub</Link>
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/dashboard/*" element={<DashboardPage />} />
          <Route path="/g/:slug/*" element={<GuestPage />} />
        </Routes>
      </WorkspaceProvider>
    </MemoryRouter>);

    fireEvent.change(await screen.findByPlaceholderText("e.g. The Island Escape"), { target: { value: "Payment Resort" } });
    fireEvent.change(screen.getByPlaceholderText("you@business.com"), { target: { value: "owner@payment.test" } });

    expect(screen.queryByLabelText("GCash registered account name")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Set up payments now" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Create business" }));
    expect(await screen.findByRole("heading", { name: "Your digital home is ready." })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Set up payments/ }));
    expect(await screen.findByRole("heading", { name: "Payments", level: 1 })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Enable GCash" }));
    fireEvent.change(screen.getByLabelText("GCash registered account name"), { target: { value: "Journey Resort GCash" } });
    fireEvent.change(screen.getByLabelText("GCash mobile number"), { target: { value: "+63 900 111 2222" } });

    fireEvent.click(screen.getByRole("button", { name: "Enable Bank transfer" }));
    fireEvent.change(screen.getByLabelText("Bank transfer bank name"), { target: { value: "Demo Bank" } });
    fireEvent.change(screen.getByLabelText("Bank transfer registered account name"), { target: { value: "Journey Resort Bank" } });
    fireEvent.change(screen.getByLabelText("Bank transfer bank account number"), { target: { value: "1234 5678 9012" } });
    expect(screen.getByLabelText("GCash registered account name")).toHaveValue("Journey Resort GCash");
    expect(screen.getByLabelText("Bank transfer bank account number")).toHaveValue("1234 5678 9012");

    fireEvent.change(screen.getByLabelText("GCash registered account name"), { target: { value: "Updated Journey GCash" } });
    fireEvent.click(screen.getByRole("button", { name: "Save payment settings" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Save payment settings" })).toBeEnabled());
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem("merqato-one-demo-v2") || "{}");
      expect(stored.business?.paymentMethods?.find((method: { methodKey?: string }) => method.methodKey === "gcash")?.accountName).toBe("Updated Journey GCash");
    });

    fireEvent.click(screen.getByRole("link", { name: "Open guest hub" }));
    expect(await screen.findByRole("heading", { name: "Payment Resort" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Payments" }));
    expect(await screen.findByRole("heading", { name: "Choose how to pay" })).toBeInTheDocument();

    // Only the two methods this business switched on are offered; each reveals its details when selected.
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.queryByText(/encrypted|receipt|₱1,240/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /^GCash/ }));
    expect(await screen.findByText("Updated Journey GCash")).toBeInTheDocument();
    expect(screen.getByText("+63 900 111 2222")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /Bank to bank transfer/ }));
    expect(await screen.findByText("Demo Bank")).toBeInTheDocument();
    expect(screen.getByText("1234 5678 9012")).toBeInTheDocument();

    expect(screen.queryByRole("heading", { name: "QR Ph" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Maya" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Demo placeholder only/)).not.toBeInTheDocument();
  }, 15000);

  it("presents the Cayo Coco payments page as a visual showcase with the real brand logos", async () => {
    render(<MemoryRouter initialEntries={["/g/cayo-coco-island-glamping/payments?demo=1"]}>
      <WorkspaceProvider>
        <Routes>
          <Route path="/g/:slug/*" element={<GuestPage />} />
        </Routes>
      </WorkspaceProvider>
    </MemoryRouter>);

    expect(await screen.findByRole("heading", { name: "Choose how to pay" })).toBeInTheDocument();
    // Visual showcase: fixed sample total, no interactive payment chooser
    expect(screen.getByRole("button", { name: /Proceed to pay ₱1,240/ })).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByText(/Demo placeholder only/)).not.toBeInTheDocument();
    // The real brand logos are shown (QR Ph, GCash, Maya acceptance marks)
    expect(screen.getByAltText("QR Ph")).toBeInTheDocument();
    expect(screen.getByAltText("GCash")).toBeInTheDocument();
    expect(screen.getByAltText("Maya")).toBeInTheDocument();
  }, 15000);
});
