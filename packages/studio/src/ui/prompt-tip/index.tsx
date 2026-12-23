import React from "react";
import { cn } from "../../utils/cn";
import { motion, AnimatePresence, cubicBezier, MotionProps } from "framer-motion";
import { usePromptTip } from "../../hooks/use-prompt-tip";

export function PromptTip() {
  const easeOutExpo = cubicBezier(0.5, 1, 0.89, 1);
  const { activePrompt, promptsHidden, showPrompt, hidePrompt } =
    usePromptTip();

  const isAbove = activePrompt?.position === "above";
  const isSharp = activePrompt?.position === "sharp";

  const MotionDiv = motion.div as React.ComponentType<
    MotionProps & React.HTMLAttributes<HTMLDivElement>
  >;

  return (
    <div
      className={cn(
        "studio-float fixed top-[calc(var(--studio-top,44px)+12px)] left-0 w-full z-10 text-studio-text text-[13px] font-normal leading-[15px] flex justify-center pointer-events-none",
        // .avatar-container global styles
        "[&_.avatar-container]:!w-[26px] [&_.avatar-container]:h-[26px] [&_.avatar-container]:min-w-[26px] [&_.avatar-container]:min-h-[26px]",
        "[&_.avatar-container:first-child]:-ml-[6px]",
        "[&_.avatar-container+span]:ml-2",
        // .avatar-background global styles
        "[&_.avatar-background]:aspect-square [&_.avatar-background]:rounded-full",
        // .above variant
        isAbove && [
          "top-[18px] z-[2000000004]",
          "max-desktop:top-[18px]",
          "[@media(max-width:1024px)_and_(orientation:landscape)]:top-[18px]",
        ],
        // .sharp variant
        isSharp && "text-studio-text"
      )}
    >
      <AnimatePresence mode="wait">
        {activePrompt?.message && !promptsHidden && (
          <MotionDiv
            className={cn(
              "mx-auto inline-flex min-h-8 max-w-[84%] items-center rounded-studio border border-studio-line-strong bg-studio-panel px-3 text-center",
              // i children styles
              "[&_i]:px-2 [&_i]:py-1 [&_i]:rounded-studio [&_i]:bg-studio-raised [&_i]:text-studio-text [&_i]:text-[13px] [&_i]:not-italic [&_i]:font-bold [&_i]:leading-[13px] [&_i]:flex [&_i]:items-center [&_i]:justify-center [&_i]:min-h-[25px] [&_i]:min-w-[25px] [&_i]:mx-2",
              "[&_i:first-child]:ml-0",
              "[&_i:last-child]:mr-0",
              "[&_i+i]:-ml-1",
            )}
            key={`prompt-${activePrompt?.id}-${activePrompt?.message}`}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ease: easeOutExpo, duration: 0.4 }}
            exit={{ opacity: 0, y: -20 }}
          >
            {activePrompt?.message}
          </MotionDiv>
        )}
      </AnimatePresence>
    </div>
  );
}
