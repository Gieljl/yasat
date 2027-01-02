import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { SnackbarProvider } from "notistack";
import { store } from "../../app/store";
import { goHome, setGameType, startGame, startNewGame } from "../game/gameSlice";
import Menu from "./menu";

const openMenu = () => fireEvent.click(screen.getByRole("button", { name: "Menu" }));
const home = () => screen.queryByRole("button", { name: "Home" });
const status = () => store.getState().game.status;

beforeEach(() => {
  store.dispatch(goHome());
  store.dispatch(setGameType("unranked"));
  render(
    <Provider store={store}>
      <SnackbarProvider>
        <Menu />
      </SnackbarProvider>
    </Provider>,
  );
});

it("has no Home on the home screen", () => {
  openMenu();
  expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument();
  expect(home()).toBeNull();
});

it("goes home at once while a game is set up", () => {
  act(() => void store.dispatch(startNewGame()));
  openMenu();
  fireEvent.click(home()!);
  expect(status()).toBe("home");
});

it("asks first during a game", async () => {
  act(() => void store.dispatch(startGame()));
  openMenu();
  fireEvent.click(home()!);
  expect(status()).toBe("started");
  fireEvent.click(await screen.findByRole("button", { name: "End Game" }));
  expect(status()).toBe("home");
});
