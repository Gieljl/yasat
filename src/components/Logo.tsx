import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { CARD_RED, INK, MINT, SERIF } from "../app/design";
import { colorOf, type Suit } from "../features/play/engine/cards";
import { SuitIcon } from "../features/play/SuitIcon";
import logo from "../yasa7.png";
import logolight from "../yasa7_light.png";

const LETTERS: [letter: string, suit: Suit][] = [
  ["Y", "hearts"],
  ["A", "spades"],
  ["S", "diamonds"],
  ["A", "clubs"],
  ["7", "spades"],
];

type Size = "small" | "medium" | "big";
const IMAGE_CLASS = { small: "App-logo-small", medium: "App-logo", big: "App-logo-big" };
const CARD_WIDTH = { small: 21, medium: 40, big: 68 };

/** The name of the app. In the new design: a hand of five cards, the last in mint. */
export function Logo({ size }: { size: Size }) {
  const theme = useTheme();
  if (theme.design !== "new") {
    return (
      <img
        src={theme.palette.mode === "light" ? logolight : logo}
        className={IMAGE_CLASS[size]}
        alt="logo"
      />
    );
  }
  const width = CARD_WIDTH[size];
  const fanned = size !== "small";
  return (
    <Box role="img" aria-label="Yasa7" sx={{ display: "flex", flexShrink: 0, px: 1, pt: fanned ? 1.5 : 0 }}>
      {LETTERS.map(([letter, suit], i) => (
        <Box
          key={i}
          sx={{
            width,
            height: fanned ? width * 1.5 : width * 1.35,
            ml: i === 0 ? 0 : fanned ? `${-width * 0.16}px` : "-2px",
            pt: fanned ? `${width * 0.1}px` : 0,
            pl: fanned ? `${width * 0.1}px` : 0,
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            alignItems: fanned ? "flex-start" : "center",
            justifyContent: fanned ? "flex-start" : "center",
            bgcolor: letter === "7" ? MINT : "#fff",
            color: colorOf({ suit }) === "red" ? CARD_RED : INK,
            border: `1px solid ${INK}`,
            borderRadius: `${Math.max(3, width * 0.12)}px`,
            font: `900 ${width * (fanned ? 0.47 : 0.72)}px/1 ${SERIF}`,
            transform: fanned ? `rotate(${(i - 2) * 6}deg)` : "none",
            transformOrigin: "50% 150%",
          }}
        >
          {letter}
          {fanned && (
            <Box sx={{ mt: `${width * 0.06}px`, ml: `${width * 0.03}px` }}>
              <SuitIcon suit={suit} size={width * 0.31} color="currentColor" />
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );
}
