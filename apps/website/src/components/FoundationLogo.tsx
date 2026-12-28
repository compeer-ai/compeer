import { ProductLogo } from "./ProductLogo";

export function FoundationLogo(props: { class?: string }) {
  return <ProductLogo name="Foundation" class={props.class} badgeClass="bg-linear-to-t from-rose-600 via-rose-700 via-30% to-rose-700" />;
}
