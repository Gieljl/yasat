import { Box } from "@mui/material";
import { INK } from "../../app/design";
import { PokerChip } from "../../components/PokerChip";
import type { CardDesign } from "./cardLook";

interface Props {
  design: CardDesign;
  score: number;
  /** The first letter of the player's name. */
  letter: string;
  /** The color of the player, and of text on it. */
  paint: string;
  onPaint: string;
  /** The color as text on the card. */
  ink: string;
  /** The notches of the chip. */
  notch: string;
  /** The color as text on white. */
  letterInk: string;
  /** On the card of the winner everything is larger. */
  large: boolean;
}

const CENTER = { display: "grid", placeItems: "center", flexShrink: 0, boxSizing: "border-box" } as const;

/** The weighted score at the left of a player's card. */
export function CardScore(props: Props) {
  const { design, score, letter, paint, onPaint, ink, notch, letterInk, large } = props;
  const text = { fontWeight: 900, lineHeight: 1 };
  const long = String(score).length > 2;

  if (design === "chip") {
    return (
      <Box sx={{ ...text, ml: 1.5, color: onPaint, fontSize: (large ? 40 : 28) * (long ? 0.75 : 1) }}>
        <PokerChip size={large ? 86 : 64} color={paint} notch={notch}>
          {score}
        </PokerChip>
      </Box>
    );
  }

  if (design === "mini") {
    return (
      <Box
        sx={{
          ...CENTER,
          ...text,
          width: large ? 68 : 50,
          height: large ? 92 : 64,
          ml: 2.25,
          mr: 0.5,
          borderRadius: large ? "10px" : "8px",
          border: `1px solid ${INK}`,
          bgcolor: paint,
          color: onPaint,
          transform: "rotate(-6deg)",
          fontSize: (large ? 46 : 32) * (long ? 0.72 : 1),
        }}
      >
        {score}
      </Box>
    );
  }

  if (design === "letter") {
    return (
      <Box sx={{ ...CENTER, ...text, width: large ? 104 : 84, gap: 0.25, fontSize: large ? 56 : 36 }}>
        {score}
        <Box sx={{ color: ink, fontSize: large ? 34 : 25 }}>{letter}</Box>
      </Box>
    );
  }

  if (design === "letterCard") {
    return (
      <Box sx={{ display: "flex", alignItems: "center", flexShrink: 0, ml: 1.5 }}>
        <Box
          sx={{
            ...text,
            boxSizing: "border-box",
            width: large ? 58 : 42,
            height: large ? 82 : 58,
            p: large ? 0.75 : 0.5,
            borderRadius: large ? "9px" : "7px",
            border: `1px solid ${INK}`,
            bgcolor: "#fff",
            color: letterInk,
            transform: "rotate(-7deg)",
            fontSize: large ? 38 : 27,
          }}
        >
          {letter}
        </Box>
        <Box sx={{ ...text, width: large ? 70 : 54, mr: -0.5, textAlign: "center", fontSize: large ? 48 : 31 }}>
          {score}
        </Box>
      </Box>
    );
  }

  const inPaint = design === "box" || design === "slant";
  return (
    <Box
      sx={{
        ...CENTER,
        ...text,
        width: large ? 104 : 84,
        // The slanted side takes some room away.
        pr: design === "slant" ? 1.5 : 0,
        pl: design === "stripe" ? 1.5 : 0,
        color: inPaint ? onPaint : undefined,
        fontSize: large ? 60 : 42,
      }}
    >
      {score}
    </Box>
  );
}

/** The part of the card in the color of the player, behind the text. */
export function CardPaint({ design, paint, large }: Omit<Props, "score" | "letter" | "onPaint" | "ink" | "notch" | "letterInk">) {
  const width = large ? 104 : 84;
  const shape =
    design === "box"
      ? { width, borderRight: `1px solid ${INK}` }
      : design === "stripe"
        ? { width: 16, borderRight: `1px solid ${INK}` }
        : design === "slant"
          ? { width: width + 12, clipPath: "polygon(0 0, 100% 0, calc(100% - 30px) 100%, 0 100%)" }
          : null;
  if (!shape) return null;
  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        borderRadius: "15px",
        pointerEvents: "none",
      }}
    >
      <Box sx={{ height: "100%", boxSizing: "border-box", bgcolor: paint, ...shape }} />
    </Box>
  );
}
