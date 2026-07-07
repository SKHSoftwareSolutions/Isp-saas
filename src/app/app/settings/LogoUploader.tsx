"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { updateLogoAction } from "./actions";

export function LogoUploader({
  orgId,
  currentLogoUrl,
  onSaved,
}: {
  orgId: string;
  currentLogoUrl: string | null;
  onSaved: (message: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(currentLogoUrl);

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop() ?? "png";
    const path = `${orgId}/logo.${ext}`;

    const { error: uploadError } = await supabase.storage.from("org-assets").upload(path, file, { upsert: true });
    if (uploadError) {
      setUploading(false);
      setError(uploadError.message);
      return;
    }

    const { data } = supabase.storage.from("org-assets").getPublicUrl(path);
    const result = await updateLogoAction(data.publicUrl);
    setUploading(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    setPreview(data.publicUrl);
    onSaved(result.message ?? "Logo updated");
  };

  return (
    <div className="flex items-center gap-3">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Organization logo" className="w-12 h-12 rounded-xl object-cover border border-line" />
      ) : (
        <div className="w-12 h-12 rounded-xl bg-teal-tint flex items-center justify-center text-teal-dark font-display font-bold">
          ?
        </div>
      )}
      <label className="text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer bg-teal-tint text-teal-dark">
        {uploading ? "Uploading…" : "Upload logo"}
        <input type="file" accept="image/*" className="hidden" onChange={onChange} disabled={uploading} />
      </label>
      {error && <p className="text-xs text-red">{error}</p>}
    </div>
  );
}
