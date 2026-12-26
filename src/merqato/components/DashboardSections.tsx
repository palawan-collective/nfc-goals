import { DashboardHub, DashboardOverview } from "./DashboardOverview";
import { BookingsManager, MenuManager, OrdersManager } from "./DashboardManagers";
import { FeedbackManager, InventoryManager, PaymentsManager, PromotionsManager, ReportsManager, RoomsManager, SettingsManager, StaffManager, TagsManager, WifiManager } from "./DashboardManagersMore";
import AgentManager from "./AgentManager";
import PassManager from "./PassManager";

export default function DashboardSections({ section }: { section: string }) {
  switch (section) {
    case "overview": return <DashboardOverview />;
    case "agent": return <AgentManager />;
    case "passes": return <PassManager />;
    case "hub": return <DashboardHub />;
    case "menu": return <MenuManager />;
    case "orders": return <OrdersManager />;
    case "bookings": return <BookingsManager />;
    case "rooms": return <RoomsManager />;
    case "inventory": return <InventoryManager />;
    case "payments": return <PaymentsManager />;
    case "wifi": return <WifiManager />;
    case "promotions": return <PromotionsManager />;
    case "feedback": return <FeedbackManager />;
    case "tags": return <TagsManager />;
    case "reports": return <ReportsManager />;
    case "staff": return <StaffManager />;
    case "settings": return <SettingsManager />;
    default: return <DashboardOverview />;
  }
}
