import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { LiveUser } from "../live";
import { initials } from "../utils";
import Popover from "./Popover";

/** The person signed in, at the top right. Everything about the business itself is in the sidebar. */
export default function AccountMenu({ user, onSignOut, children }: { user: LiveUser; onSignOut: () => void; children?: ReactNode }) {
  return <Popover
    label="Your account"
    buttonClassName="mq-account-button"
    button={<><span className="mq-avatar-circle">{initials(user.name)}</span><span className="mq-account-button__name">{user.name}</span><ChevronDown /></>}
    className="mq-account-menu"
  >
    <strong>{user.name}</strong><span>{user.email}</span>
    {children}
    {!user.noLogin && <button type="button" onClick={onSignOut}>Sign out</button>}
  </Popover>;
}
