import { animate as motionAnimate } from "motion";

export function toast(element: () => HTMLElement | undefined) {
  return {
    async onEnter() {
      const target = element();
      if (target) {
        await motionAnimate(
          target,
          {
            opacity: [0, 1],
            scale: [0.98, 1],
            filter: ["blur(2px)", "blur(0px)"],
          },
          { duration: 0.25, ease: "easeOut" },
        ).finished;
      }
    },
    async onExit() {
      const target = element();
      if (target) {
        await motionAnimate(
          target,
          {
            opacity: [1, 0],
            scale: [1, 0.98],
            filter: ["blur(0px)", "blur(2px)"],
          },
          { duration: 0.25, ease: "easeIn" },
        ).finished;
      }
    },
  };
}

export const animate = {
  toast,
};
