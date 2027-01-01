import { Box } from "@mui/material";
import { FullScreenDialog } from "../../components/FullScreenDialog";
import { t } from "../../app/language";
import RulesText from "./RulesText";

export function RulesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <FullScreenDialog
      open={open}
      onClose={onClose}
      title={t("{game} rules explained", { game: "Yasat" })}
    >
      <Box sx={{ p: 3 }}>
        <RulesText />
      </Box>
    </FullScreenDialog>
  );
}
