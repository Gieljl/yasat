import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { store } from "../../app/store";
import { goHome, setGameType, setGameView, startGame, startNewGame } from "../game/gameSlice";
import Menu from "./menu";

const home = () => screen.queryByRole("button", { name: "Back to home" });
const status = () => store.getState().game.status;

beforeEach(() => {
  store.dispatch(goHome());
  store.dispatch(setGameType("unranked"));
  render(
    <Provider store={store}>
      <Menu />
    </Provider>,
  );
});

it("goes home at once while a game is set up, and has no home button there", () => {
  expect(home()).toBeNull();
  act(() => void store.dispatch(startNewGame()));
  fireEvent.click(home()!);
  expect(status()).toBe("home");
  expect(home()).toBeNull();
});

it("asks first during a game", () => {
  act(() => {
    store.dispatch(startGame());
    store.dispatch(setGameView("new"));
  });
  fireEvent.click(home()!);
  expect(status()).toBe("started");
  fireEvent.click(screen.getByRole("button", { name: "End Game" }));
  expect(status()).toBe("home");
});

it("leaves the room to the buttons of your turn at the table", () => {
  act(() => {
    store.dispatch(startGame());
    store.dispatch(setGameView("play"));
  });
  expect(home()).toBeNull();
});
