import { BUILD_OPEN_ACCESS } from "../buildMode";
import { isSampleWorkspace } from "../dashboardData";
import { useWorkspace } from "../WorkspaceContext";

/** On top of every demo dashboard, so nobody takes the sample for a real account. It is also the one way out of the demo. */
export default function DemoBar() {
  const { mode, data, startLive } = useWorkspace();
  if (mode !== "demo") return null;
  return <div className="mq-demo-bar">
    <p><b>Demo</b>{isSampleWorkspace(data) ? "Cayo Coco with sample sales, bookings and stock. Try anything: changes stay in this browser." : "This business is saved only in this browser."}</p>
    {!BUILD_OPEN_ACCESS && <button type="button" onClick={startLive}>Exit demo</button>}
  </div>;
}
