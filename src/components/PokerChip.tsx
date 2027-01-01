import type { ReactNode } from "react";
import { Box } from "@mui/material";
import { INK } from "../app/design";

interface Props {
  size: number;
  color: string;
  /** The color of the notches along the edge. */
  notch: string;
  children: ReactNode;
}

/** A poker chip with something in the middle. Font and text color go on the outside. */
export function PokerChip({ size, color, notch, children }: Props) {
  const round = {
    display: "grid",
    placeItems: "center",
    boxSizing: "border-box",
    borderRadius: "50%",
    border: `1px solid ${INK}`,
  } as const;
  return (
    <Box
      sx={{
        ...round,
        flexShrink: 0,
        width: size,
        height: size,
        background: `repeating-conic-gradient(from -11deg, ${notch} 0 22deg, ${color} 22deg 60deg)`,
      }}
    >
      <Box sx={{ ...round, width: "76%", height: "76%", bgcolor: color }}>{children}</Box>
    </Box>
  );
}
