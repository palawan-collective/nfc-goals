import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { MerqatoLogo } from "../components/Brand";

export default function NotFound() {
  return (
    <div className="mq-guest-loading">
      <MerqatoLogo />
      <Compass />
      <h1>This page isn’t available</h1>
      <p>Return to MerQato One to explore the platform.</p>
      <Link className="mq-primary-button" to="/">Return home</Link>
    </div>
  );
}
