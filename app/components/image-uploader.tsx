"use client";

import { useRef, useState } from "react";

type Props = { purpose: "avatar" | "cover"; value: string; onChange: (key: string) => void; initials?: string; };

function publicMediaUrl(key: string) {
  return `/media/${key.split("/").map(encodeURIComponent).join("/")}`;
}

async function optimizeImage(file: File, purpose: "avatar" | "cover") {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG or WebP image");
  if (file.size > 12 * 1024 * 1024) throw new Error("Original image must be under 12 MB");
  const bitmap = await createImageBitmap(file);
  const maxWidth = purpose === "avatar" ? 640 : 1800;
  const maxHeight = purpose === "avatar" ? 640 : 1200;
  const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not process this image");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", purpose === "avatar" ? 0.86 : 0.82));
  if (!blob) throw new Error("Your browser could not compress this image");
  return new File([blob], `${purpose}-${Date.now()}.webp`, { type: "image/webp" });
}

export default function ImageUploader({ purpose, value, onChange, initials = "BP" }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true); setError("");
    try {
      const optimized = await optimizeImage(file, purpose);
      const form = new FormData(); form.append("file", optimized); form.append("purpose", purpose);
      const response = await fetch("/api/media/upload", { method: "POST", body: form });
      const data = await response.json() as { asset?: { key: string }; error?: string };
      if (!response.ok || !data.asset) throw new Error(data.error || "Upload failed");
      onChange(data.asset.key);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Upload failed"); }
    finally { setUploading(false); if (input.current) input.current.value = ""; }
  };
  const preview = value ? publicMediaUrl(value) : null;
  return (
    <div className={`image-uploader ${purpose}`}>
      <button type="button" className="image-upload-preview" onClick={() => input.current?.click()} aria-label={`Upload ${purpose} image`}>
        {preview ? <img src={preview} alt="Uploaded preview" /> : purpose === "avatar" ? <span>{initials}</span> : <div><b>＋</b><small>Add cover image</small></div>}
        {uploading && <i>Optimizing…</i>}
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => upload(event.target.files?.[0])} hidden />
      <div className="image-upload-controls"><button type="button" onClick={() => input.current?.click()}>{value ? "Replace image" : "Choose image"}</button>{value && <button type="button" onClick={() => onChange("")}>Remove</button>}</div>
      <small>{purpose === "avatar" ? "Square image recommended. Automatically compressed." : "Landscape image recommended. Maximum 12 MB before compression."}</small>
      {error && <em>{error}</em>}
    </div>
  );
}
