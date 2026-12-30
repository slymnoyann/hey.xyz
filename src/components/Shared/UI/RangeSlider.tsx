import * as SliderPrimitive from "@radix-ui/react-slider";
import { cva, type VariantProps } from "class-variance-authority";
import type { Ref } from "react";
import { memo } from "react";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";

const thumbVariants = cva(
  "block bg-text-primary active:scale-110 motion-reduce:active:scale-100",
  {
    defaultVariants: { showValueInThumb: false },
    variants: {
      showValueInThumb: {
        false: "size-5 rounded-full",
        true: "rounded-control px-2 py-1 font-bold text-surface-raised text-xs"
      }
    }
  }
);

interface RangeSliderProps
  extends SliderPrimitive.SliderProps,
    VariantProps<typeof thumbVariants> {
  className?: string;
  displayValue?: string;
  ref?: Ref<HTMLSpanElement>;
}

const RangeSlider = ({
  className = "",
  displayValue,
  ref,
  showValueInThumb,
  ...rest
}: RangeSliderProps) => {
  const { t } = useLocale();

  return (
    <SliderPrimitive.Root
      className={cn(
        "relative flex h-5 w-full touch-none select-none items-center",
        className
      )}
      max={100}
      ref={ref}
      step={1}
      {...rest}
    >
      <SliderPrimitive.Track className="relative h-1 grow rounded-full bg-border-default">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-brand-500" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={t("common.accessibility.slider")}
        className={thumbVariants({ showValueInThumb })}
      >
        {showValueInThumb ? displayValue || rest.value : null}
      </SliderPrimitive.Thumb>
    </SliderPrimitive.Root>
  );
};

export default memo(RangeSlider);
