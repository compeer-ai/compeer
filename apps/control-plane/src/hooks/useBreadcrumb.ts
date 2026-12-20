import { useLocation } from "@solidjs/router";
import { createMemo } from "solid-js";
import { breadcrumbLinks } from "./breadcrumb";

export function useBreadcrumb() {
  const location = useLocation();
  return createMemo(() => breadcrumbLinks(location.pathname));
}
