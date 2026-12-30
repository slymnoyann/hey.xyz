import { Transition } from "@headlessui/react";
import {
  Children,
  cloneElement,
  Fragment,
  type ReactElement,
  type ReactNode,
  useState
} from "react";
import cn from "@/helpers/cn";
import { T_DROPDOWN_ENTER, T_DROPDOWN_LEAVE } from "@/helpers/transitionsDev";

interface MenuTransitionProps {
  children: ReactNode;
  origin?:
    | "top-left"
    | "top-center"
    | "top-right"
    | "bottom-left"
    | "bottom-center"
    | "bottom-right";
  show?: boolean;
}

const MenuTransition = ({
  children,
  origin = "top-right",
  show
}: MenuTransitionProps) => {
  const [phase, setPhase] = useState<"rest" | "open" | "closing">("rest");
  const child = Children.only(children) as ReactElement<{
    className?: string;
    "data-origin"?: string;
  }>;

  return (
    <Transition
      afterLeave={() => setPhase("rest")}
      as={Fragment}
      beforeEnter={() => {
        setPhase("rest");
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setPhase("open");
          });
        });
      }}
      beforeLeave={() => setPhase("closing")}
      enter={T_DROPDOWN_ENTER}
      leave={T_DROPDOWN_LEAVE}
      show={show}
    >
      {cloneElement(child, {
        className: cn(
          "t-dropdown",
          phase === "open" && "is-open",
          phase === "closing" && "is-closing",
          child.props.className
        ),
        "data-origin": origin
      })}
    </Transition>
  );
};

export default MenuTransition;
