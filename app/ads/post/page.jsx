import { permanentRedirect } from "next/navigation";

// Preserve old bookmarks while directing users to the current verified posting flow.
export default function LegacyPostAdPage() {
  permanentRedirect("/post-ad");
}
