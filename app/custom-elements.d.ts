import type { DetailedHTMLProps, HTMLAttributes } from "react";

type OetBridgeAttributes = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  "tool-name": string;
  mode?: "bar" | "badge";
  tone?: "light" | "dark";
  behavior?: "static" | "sticky";
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  "home-url"?: string;
  "explore-url"?: string;
  "open-links"?: "new" | "same";
  "hide-in-fullscreen"?: string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "oet-brand-bridge": OetBridgeAttributes;
    }
  }
}
