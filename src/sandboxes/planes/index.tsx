// Sandbox entry for the planes look pass: registers only PlanesShort (bundles faster, keeps the other videos out).
import React from "react";
import { Composition, registerRoot } from "remotion";
import { PlanesShort, PLANES_FRAMES } from "../../videos/planes/Bridge";

const Root: React.FC = () => <Composition id="PlanesShort" component={PlanesShort} durationInFrames={PLANES_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
