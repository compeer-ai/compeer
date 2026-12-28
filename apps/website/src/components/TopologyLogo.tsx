import { ProductLogo } from "./ProductLogo";

export function TopologyLogo(props: { class?: string }) {
  return <ProductLogo name="Topology" class={props.class} badgeClass="bg-linear-to-t from-blue-700 via-blue-800 via-30% to-blue-800" />;
}
