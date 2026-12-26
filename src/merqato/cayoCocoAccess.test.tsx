import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { resolveBusinessSlug } from "./cayoCoco";
import CayoCocoAccessPage from "./pages/CayoCocoAccessPage";

function reply(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function DashboardProbe() {
  const location = useLocation();
  return <output>dashboard:{location.search}</output>;
}

function stubAccess(status: { authenticated: boolean; businessId?: string }, post: (body: { code?: string }) => Response) {
  const fetchMock = vi.fn(async (input: string, init: RequestInit = {}) => {
    const method = (init.method || "GET").toUpperCase();
    if (input === "/api/access/cayo-coco" && method === "GET") return reply(200, status);
    if (input === "/api/access/cayo-coco" && method === "POST") return post(JSON.parse(String(init.body || "{}")));
    return reply(404, { error: "Not found." });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function openAccess() {
  return render(<MemoryRouter initialEntries={["/cayo-coco"]}>
    <Routes>
      <Route path="/cayo-coco" element={<CayoCocoAccessPage />} />
      <Route path="/dashboard/*" element={<DashboardProbe />} />
    </Routes>
  </MemoryRouter>);
}

describe("Cayo Coco dedicated access", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens the Cayo Coco workspace with the shared access code and no email or password", async () => {
    const fetchMock = stubAccess({ authenticated: false }, (body) => body.code === "COCO-7F2K-9R3T"
      ? reply(200, { ok: true, businessId: "biz-coco", slug: "cayo-coco-island-glamping", name: "Cayo Coco Island Glamping" })
      : reply(401, { error: "That access code is not right." }));
    openAccess();

    const input = await screen.findByLabelText("Access code");
    expect(screen.queryByLabelText("Email address")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: "COCO-7F2K-9R3T" } });
    fireEvent.click(screen.getByRole("button", { name: "Open workspace" }));

    expect(await screen.findByText("dashboard:?business=biz-coco")).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
    expect(post?.[0]).toBe("/api/access/cayo-coco");
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ code: "COCO-7F2K-9R3T" });
  });

  it("shows the server message for a wrong access code and keeps the form", async () => {
    stubAccess({ authenticated: false }, () => reply(401, { error: "That access code is not right." }));
    openAccess();

    fireEvent.change(await screen.findByLabelText("Access code"), { target: { value: "WRONG-CODE" } });
    fireEvent.click(screen.getByRole("button", { name: "Open workspace" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("That access code is not right.");
    expect(screen.getByLabelText("Access code")).toBeInTheDocument();
  });

  it("skips the code when this device is already signed in to Cayo Coco", async () => {
    stubAccess({ authenticated: true, businessId: "biz-coco" }, () => reply(500, { error: "Not expected." }));
    openAccess();

    const link = await screen.findByRole("link", { name: /Open Cayo Coco workspace/ });
    expect(link).toHaveAttribute("href", "/dashboard?business=biz-coco");
    expect(screen.queryByLabelText("Access code")).not.toBeInTheDocument();
  });

  it("accepts the short Cayo Coco guest address as the real business", () => {
    expect(resolveBusinessSlug("cayo-coco")).toBe("cayo-coco-island-glamping");
    expect(resolveBusinessSlug("cayococo")).toBe("cayo-coco-island-glamping");
    expect(resolveBusinessSlug("another-business")).toBe("another-business");
  });
});
