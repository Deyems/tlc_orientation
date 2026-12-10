"use client";

import { Check, Download, LoaderCircle, Share2 } from "lucide-react";
import { useState } from "react";

const W = 1080;
const H = 1440;

/** Draws a phone-friendly pass image (name, QR, code) and downloads it as a PNG. */
async function drawPass(code: string, name: string, unit: string | null): Promise<Blob> {
  const QRCode = (await import("qrcode")).default;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const sans = getComputedStyle(document.body).fontFamily;
  const display = getComputedStyle(document.documentElement).getPropertyValue("--font-fraunces") || "Georgia";

  // Background and header band
  ctx.fillStyle = "#faf7f1";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#0b1f19";
  ctx.fillRect(0, 0, W, 520);

  ctx.fillStyle = "#f0d08a";
  ctx.font = `600 34px ${sans}`;
  ctx.letterSpacing = "6px";
  ctx.fillText("TLC 2026 · ACCREDITATION PASS", 80, 130);
  ctx.letterSpacing = "0px";

  ctx.fillStyle = "#ffffff";
  let size = 84;
  ctx.font = `600 ${size}px ${display}, Georgia, serif`;
  while (ctx.measureText(name).width > W - 160 && size > 44) {
    size -= 4;
    ctx.font = `600 ${size}px ${display}, Georgia, serif`;
  }
  ctx.fillText(name, 80, 250);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = `400 38px ${sans}`;
  ctx.fillText(unit ? `${unit} unit` : "Any unit", 80, 320);

  // QR card
  const card = { x: 190, y: 400, s: 700 };
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(11,31,25,0.15)";
  ctx.shadowBlur = 40;
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.s, card.s, 40);
  ctx.fill();
  ctx.shadowBlur = 0;
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, code, { errorCorrectionLevel: "M", margin: 0, width: 600, color: { dark: "#0b1f19", light: "#ffffff" } });
  ctx.drawImage(qr, card.x + 50, card.y + 50, 600, 600);

  ctx.textAlign = "center";
  ctx.fillStyle = "#14332a";
  ctx.font = `600 64px ui-monospace, Menlo, monospace`;
  ctx.fillText(code, W / 2, 1210);
  ctx.fillStyle = "#57534e";
  ctx.font = `400 34px ${sans}`;
  ctx.fillText("Show this at accreditation on TLC outreach day", W / 2, 1290);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}

export function PassActions({ code, name, unit }: { code: string; name: string; unit: string | null }) {
  const [saving, setSaving] = useState(false);
  const [shared, setShared] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const blob = await drawPass(code, name, unit);
      const file = new File([blob], `tlc-2026-pass-${code}.png`, { type: "image/png" });
      // On phones, the share sheet offers "Save image" / WhatsApp; elsewhere download the file.
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My TLC 2026 pass" }).catch(() => {});
      } else {
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } finally {
      setSaving(false);
    }
  };

  const shareLink = async () => {
    const url = window.location.origin + window.location.pathname; // drop ?welcome=…
    if (navigator.share) {
      await navigator.share({ title: "My TLC 2026 pass", url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    }
  };

  return (
    <div className="mt-5 grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-pine-800 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-pine-900/15 transition hover:bg-pine-900 disabled:opacity-70"
      >
        {saving ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
        Save pass image
      </button>
      <button
        type="button"
        onClick={shareLink}
        className="inline-flex items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-ink transition hover:border-pine-400"
      >
        {shared ? <Check className="size-4 text-pine-700" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
        {shared ? "Link copied" : "Save link"}
      </button>
    </div>
  );
}
