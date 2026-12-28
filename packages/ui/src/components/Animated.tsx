import { animate } from "motion";
import { children, omit, onSettled } from "solid-js";
import type { Props } from "../types";

function createAnimated(
  name: string,
  options: { fade?: boolean; grow?: boolean; blur?: boolean },
) {
  return function AnimatedComponent(props: Props) {
    const rest = omit(props, "children", "class", "ref");
    const resolved = children(function () { return props.children; });
    let element!: HTMLDivElement;

    onSettled(function () {
      const animation = animate(
        element,
        {
          ...(options.fade && { opacity: [0, 1] }),
          ...(options.grow && { scale: [0.98, 1] }),
          ...(options.blur && { filter: ["blur(8px)", "blur(0px)"] }),
        },
        { duration: 0.25, ease: "easeOut" },
      );
      return function () { animation.stop(); };
    });

    return (
      <div
        {...rest}
        ref={function (el) {
          element = el;
          if (typeof props.ref === "function") { props.ref(el); }
        }}
        class={[`compeer-animated-${name}`, props.class]}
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
