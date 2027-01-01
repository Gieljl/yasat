/** The entry of the test version as a Claude artifact: see scripts/build-artifact.mjs. */
import React from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import App from "../App";
import Loading from "../Loading";
import { persistor, store } from "../app/store";
import "../index.css";
import { Desktop } from "./Desktop";
import { inPhone, isTestMode, onModeChange } from "./testMode";

const root = createRoot(document.getElementById("root")!);
// Room for more than a phone, and not worked by touch: a phone on its side is wide too.
const desktop = window.matchMedia("(min-width: 500px) and (not (pointer: coarse))");
if (inPhone) document.documentElement.classList.add("in-phone");

const draw = () =>
  root.render(
    <React.StrictMode>
      {desktop.matches && !inPhone ? (
        <Desktop />
      ) : (
        <Provider store={store}>
          <PersistGate loading={<Loading />} persistor={persistor}>
            <App key={String(isTestMode)} />
          </PersistGate>
        </Provider>
      )}
    </React.StrictMode>
  );

onModeChange(draw);
desktop.addEventListener("change", draw);
draw();
