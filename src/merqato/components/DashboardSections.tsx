import { DashboardHub, DashboardOverview } from "./DashboardOverview";
import { BookingsManager, InquiriesManager, MenuManager, OrdersManager } from "./DashboardManagers";
import { FeedbackManager, PaymentsManager, PromotionsManager, ReportsManager, SettingsManager, StaffManager, TagsManager, WifiManager } from "./DashboardManagersMore";
import { InventoryManager, RoomsManager } from "./RoomsInventory";

export default function DashboardSections({ section }: { section: string }) {
  switch (section) {
    case "overview": return <DashboardOverview />;
    case "hub": return <DashboardHub />;
    case "menu": return <MenuManager />;
    case "orders": return <OrdersManager />;
    case "bookings": return <BookingsManager />;
    case "rooms": return <RoomsManager />;
    case "inventory": return <InventoryManager />;
    case "inquiries": return <InquiriesManager />;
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
