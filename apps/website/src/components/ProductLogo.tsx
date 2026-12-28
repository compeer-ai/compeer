import { Logo } from "./Logo";

function ProductLogo(props: { name: string; badgeClass: string }) {
  return (
    <span class="inline-flex items-center gap-3">
      <Logo height={10} />
      <span class={`inline-flex h-7 items-center justify-center rounded-md px-2 text-sm font-semibold uppercase text-white ${props.badgeClass}`}>
        {props.name}
      </span>
    </span>
  );
}

export function FoundationLogo() {
  return <ProductLogo name="Foundation" badgeClass="bg-linear-to-t from-rose-600 via-rose-700 via-30% to-rose-700" />;
}

export function TopologyLogo() {
  return <ProductLogo name="Topology" badgeClass="bg-linear-to-t from-blue-700 via-blue-800 via-30% to-blue-800" />;
}

export function BlueprintLogo() {
  return <ProductLogo name="Blueprint" badgeClass="bg-linear-to-t from-emerald-700 via-emerald-800 via-30% to-emerald-800" />;
}
