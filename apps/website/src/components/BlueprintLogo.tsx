import { ProductLogo } from "./ProductLogo";

export function BlueprintLogo(props: { class?: string }) {
  return <ProductLogo name="Blueprint" class={props.class} badgeClass="bg-linear-to-t from-emerald-700 via-emerald-800 via-30% to-emerald-800" />;
}
