"use client";

import { useState } from "react";
import ImageUploader from "../components/image-uploader";

type ProfileForm = { displayName: string; handle: string; bio: string; avatarKey: string; websiteUrl: string; xUrl: string; linkedinUrl: string; supportUrl: string; supportLabel: string; preferredLanguage: string; };

export default function OnboardingForm({ initialProfile, isEditing }: { initialProfile: ProfileForm; isEditing: boolean }) {
  const [form, setForm] = useState(initialProfile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const update = (key: keyof ProfileForm, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to save profile");
      window.location.href = "/dashboard";
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save profile"); setSaving(false); }
  };
  return (
    <form className="onboarding-form" onSubmit={submit}>
      <div className="profile-live-preview"><span className="profile-preview-avatar">{form.avatarKey ? <img src={`/media/${form.avatarKey.split("/").map(encodeURIComponent).join("/")}`} alt="Profile preview" /> : form.displayName.slice(0, 2).toUpperCase() || "BP"}</span><div><small>YOUR AUTHOR PAGE</small><strong>{form.displayName || "Your name"}</strong><span>@{form.handle || "your-handle"}</span></div><i>LIVE PREVIEW</i></div>
      <div className="onboarding-fields">
        <label>Profile image<ImageUploader purpose="avatar" value={form.avatarKey} onChange={(key) => update("avatarKey", key)} initials={form.displayName.slice(0, 2).toUpperCase() || "BP"} /></label>
        <label>Display name<input value={form.displayName} onChange={(e) => update("displayName", e.target.value)} placeholder="Your public name" maxLength={60} required /></label>
        <label>Unique handle<div className="handle-field"><span>blogpress.blog/@</span><input value={form.handle} onChange={(e) => update("handle", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} placeholder="your-handle" maxLength={30} required /></div><small>Letters, numbers and hyphens only.</small></label>
        <label>Short bio<textarea value={form.bio} onChange={(e) => update("bio", e.target.value)} placeholder="What do you write about?" maxLength={320} required /><small>{form.bio.length}/320</small></label>
        <label>Personal website<input type="url" value={form.websiteUrl} onChange={(e) => update("websiteUrl", e.target.value)} placeholder="https://yourwebsite.com" /></label>
        <div className="onboarding-two"><label>X / Twitter<input type="url" value={form.xUrl} onChange={(e) => update("xUrl", e.target.value)} placeholder="https://x.com/username" /></label><label>LinkedIn<input type="url" value={form.linkedinUrl} onChange={(e) => update("linkedinUrl", e.target.value)} placeholder="https://linkedin.com/in/..." /></label></div>
        <div className="creator-support-fields"><span>CREATOR MONETIZATION</span><p>Add a secure external payment, membership or tip-page link. BlogPress tracks clicks, while payments stay with your chosen provider.</p><label>Support / tip URL<input type="url" value={form.supportUrl} onChange={(e) => update("supportUrl", e.target.value)} placeholder="https://razorpay.me/@you or https://buymeacoffee.com/you" /></label><label>Button text<input value={form.supportLabel} onChange={(e) => update("supportLabel", e.target.value)} placeholder="Support my work" maxLength={40}/></label></div>
        <label>Writing language<select value={form.preferredLanguage} onChange={(e) => update("preferredLanguage", e.target.value)}><option value="en">English</option><option value="hi">Hindi</option></select></label>
      </div>
      {error && <p className="onboarding-error">{error}</p>}
      <button className="complete-profile" disabled={saving}>{saving ? "Saving your profile…" : isEditing ? "Save profile changes" : "Create my author page"}<span>→</span></button>
      <p className="onboarding-note">By continuing, you agree to the BlogPress community and publishing guidelines.</p>
    </form>
  );
}
