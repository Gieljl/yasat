import { Stack, Switch, Typography } from "@mui/material";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { t } from "../../app/language";
import { changeSettings, selectSettings } from "./settingsSlice";

/** Between the classic and the new design of the app. */
export function DesignSwitch() {
  const dispatch = useAppDispatch();
  const isNew = useAppSelector(selectSettings).design === "new";
  const choose = (design: "classic" | "new") => dispatch(changeSettings({ design }));
  const label = (design: "classic" | "new", text: string) => (
    <Typography
      onClick={() => choose(design)}
      sx={{ cursor: "pointer", py: 1, fontWeight: isNew === (design === "new") ? 700 : 400 }}
    >
      {text}
    </Typography>
  );
  return (
    <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.5}>
      {label("classic", "Classic")}
      <Switch
        checked={isNew}
        onChange={(_, checked) => choose(checked ? "new" : "classic")}
        inputProps={{ "aria-label": t("New design") }}
      />
      {label("new", "New")}
    </Stack>
  );
}
