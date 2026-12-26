"use client";



type Props = {
  toolName: string;
  mode?: "bar" | "badge";
  tone?: "light" | "dark";
  behavior?: "static" | "sticky";
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  hideInFullscreen?: boolean;
};

export default function OetBrandBridge({
  toolName,
  mode = "bar",
  tone = "light",
  behavior = "static",
  position = "bottom-left",
  hideInFullscreen = false,
}: Props) {
  return (
    <>
      <oet-brand-bridge
        tool-name={toolName}
        mode={mode}
        tone={tone}
        behavior={behavior}
        position={position}
        hide-in-fullscreen={hideInFullscreen ? "" : undefined}
      />
    </>
  );
}
