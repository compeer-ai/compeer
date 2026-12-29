/* @refresh reload */
import { render } from "@solidjs/web";
import "./index.css";
import App from "./App.tsx";
import "@fontsource-variable/golos-text";

const root = document.getElementById("root");

render(function () { return <App />; }, root!);
