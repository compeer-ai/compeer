import { animate } from "motion";
import { children, onCleanup, onMount, splitProps } from "solid-js";
import type { Props } from "../types";

function createAnimated(
  name: string,
  options: { fade?: boolean; grow?: boolean; blur?: boolean },
) {
  return function AnimatedComponent(props: Props) {
    const [local, rest] = splitProps(props, [
      "children",
      "class",
      "classList",
      "ref",
    ]);
    const resolved = children(() => local.children);
    let element!: HTMLDivElement;

    onMount(() => {
      const animation = animate(
        element,
        {
          ...(options.fade && { opacity: [0, 1] }),
          ...(options.grow && { scale: [0.98, 1] }),
          ...(options.blur && { filter: ["blur(8px)", "blur(0px)"] }),
        },
        { duration: 0.25, ease: "easeOut" },
      );
      onCleanup(() => animation.stop());
    });

    return (
      <div
        {...rest}
        ref={(el) => {
          element = el;
          if (typeof local.ref === "function") local.ref(el);
        }}
        class={`compeer-animated-${name} ${local.class ?? ""}`.trim()}
        classList={local.classList}
        data-compeer-component={`Animated.${name}`}
      >
        {resolved()}
      </div>
    );
  };
}

const FadeIn = createAnimated("FadeIn", { fade: true });
const GrowFadeIn = createAnimated("GrowFadeIn", { grow: true, fade: true });
const BlurIn = createAnimated("BlurIn", { blur: true });
const BlurFadeIn = createAnimated("BlurFadeIn", { blur: true, fade: true });
const GrowBlurFadeIn = createAnimated("GrowBlurFadeIn", {
  grow: true,
  blur: true,
  fade: true,
});

export const Animated = {
  FadeIn,
  GrowFadeIn,
  BlurFadeIn,
  BlurIn,
  GrowBlurFadeIn,
};
