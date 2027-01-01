import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { store } from "../../app/store";
import { PlayerHand } from "./PlayerHand";
import { resetPlayers } from "./playersSlice";

const name = () => screen.getByRole("textbox");
const button = (label: string) => screen.getByRole("button", { name: label });

beforeEach(() => {
  store.dispatch(resetPlayers());
  render(
    <Provider store={store}>
      <PlayerHand />
    </Provider>,
  );
  fireEvent.click(button("Add player"));
});

it("adds players one after the other, each with a free color", () => {
  fireEvent.change(name(), { target: { value: " Anna " } });
  fireEvent.click(button("Add and make another"));
  expect(name()).toHaveValue("");
  fireEvent.change(name(), { target: { value: "Bob" } });
  fireEvent.click(button("Add"));
  const { players } = store.getState();
  expect(players.map((p) => p.name)).toEqual(["Anna", "Bob"]);
  expect(players[0].color).not.toBe(players[1].color);
});

it("refuses a name and a color that are taken", () => {
  fireEvent.change(name(), { target: { value: "Anna" } });
  fireEvent.click(button("Add and make another"));
  const { color } = store.getState().players[0];
  expect(button(`color ${color}, taken`)).toBeDisabled();
  fireEvent.change(name(), { target: { value: "Anna" } });
  expect(screen.getByRole("status")).toHaveTextContent("This name is taken.");
  expect(button("Add")).toBeDisabled();
});
