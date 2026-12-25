import { permanentRedirect } from "next/navigation";

export default function DisclaimerRedirectPage() {
  permanentRedirect("/legal/safety");
}
