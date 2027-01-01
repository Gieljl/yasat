import React from "react";
import qrcode from "qrcode-generator";

/** A QR code, black on white in both themes: that is what cameras read best. */
export function QrCode({ text, label, size = 190 }: { text: string; label: string; size?: number }) {
  const { path, count } = React.useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    let path = "";
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
    }
    return { path, count };
  }, [text]);
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`-3 -3 ${count + 6} ${count + 6}`}
      shapeRendering="crispEdges"
      style={{ background: "#fff", borderRadius: 12 }}
    >
      <path d={path} fill="#000" />
    </svg>
  );
}
