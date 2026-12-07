import { Link } from "react-router-dom";
import PageMessage from "../components/PageMessage";

export default function NotFoundPage() {
  return (
    <PageMessage title="Page not found">
      <p>This page does not exist in HuskLedger.</p>
      <Link to="/" className="btn-metal mt-6">
        Go to today
      </Link>
    </PageMessage>
  );
}
