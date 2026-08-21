import Link from "next/link";
import { requireChatGPTUser } from "../chatgpt-auth";
import { ensureUser } from "../../lib/current-user";
import OnboardingForm from "./onboarding-form";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const identity = await requireChatGPTUser("/onboarding");
  const user = await ensureUser(identity);
  return (
    <main className="onboarding-page">
      <header className="onboarding-nav"><Link href="/" className="brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link><div><span>CREATOR SETUP</span><b>{user.onboardingComplete ? "Edit profile" : "Step 1 of 1"}</b></div></header>
      <section className="onboarding-layout">
        <div className="onboarding-copy"><span className="section-kicker">YOUR PUBLIC IDENTITY</span><h1>Give your ideas<br />a place to <em>live.</em></h1><p>This information creates your public BlogPress author page. You can update it whenever your work changes.</p><div className="profile-promise"><span>✓</span><p><strong>Your email stays private</strong><small>Readers only see the information you choose to publish.</small></p></div></div>
        <OnboardingForm initialProfile={{ displayName: user.displayName, handle: user.handle, bio: user.bio, avatarKey: user.avatarKey || "", websiteUrl: user.websiteUrl || "", xUrl: user.xUrl || "", linkedinUrl: user.linkedinUrl || "", supportUrl: user.supportUrl || "", supportLabel: user.supportLabel || "Support my work", preferredLanguage: user.preferredLanguage }} isEditing={user.onboardingComplete} />
      </section>
    </main>
  );
}
