import { announceRoutes } from "@solidjs/prerender";
import { Router } from "./router";
import "@fontsource-variable/golos-text";
import "./app.css";

export default function App() {
  announceRoutes(Router);
  return (
    <Router />
  );
}
