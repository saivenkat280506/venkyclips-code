import React from "react";
import { Composition } from "remotion";
import { PlanesShort, PLANES_FRAMES } from "./videos/planes/Bridge";
import { PaperpotShort, PAPERPOT_FRAMES } from "./videos/paperpot/Bridge";
import { PagodaShort, PAGODA_FRAMES } from "./videos/pagoda/Bridge";
import { MousemillShort, MOUSEMILL_FRAMES } from "./videos/mousemill/Bridge";
import { InspectorShort, INSPECTOR_FRAMES } from "./videos/inspector/Bridge";
import { PigeonsShort, PIGEONS_FRAMES } from "./videos/pigeons/Bridge";
import { TichborneShort, TICHBORNE_FRAMES } from "./videos/tichborne/Bridge";
import { DamShort, DAM_FRAMES } from "./videos/dam/Bridge";
import { DrydockShort, DRYDOCK_FRAMES } from "./videos/drydock/Bridge";
import { EggnogShort, EGGNOG_FRAMES } from "./videos/eggnog/Bridge";
import { KfcjapanShort, KFCJAPAN_FRAMES } from "./videos/kfcjapan/Bridge";
import { XmasbanShort, XMASBAN_FRAMES } from "./videos/xmasban/Bridge";
import { BellmoveShort, BELLMOVE_FRAMES } from "./videos/bellmove/Bridge";
import { GroomShort, GROOM_FRAMES } from "./videos/groom/Bridge";
import { ChimpShort, CHIMP_FRAMES } from "./videos/chimp/Bridge";
import { IslandShort, ISLAND_FRAMES } from "./videos/island/Bridge";
import { PalaceShort, PALACE_FRAMES } from "./videos/palace/Bridge";
import { ModheraShort, MODHERA_FRAMES } from "./videos/modhera/Bridge";
import { CoweyesShort, COWEYES_FRAMES } from "./videos/coweyes/Bridge";

export const Root: React.FC = () => (
  <>
    <Composition id="PlanesShort" component={PlanesShort} durationInFrames={PLANES_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PaperpotShort" component={PaperpotShort} durationInFrames={PAPERPOT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PagodaShort" component={PagodaShort} durationInFrames={PAGODA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MousemillShort" component={MousemillShort} durationInFrames={MOUSEMILL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="InspectorShort" component={InspectorShort} durationInFrames={INSPECTOR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PigeonsShort" component={PigeonsShort} durationInFrames={PIGEONS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TichborneShort" component={TichborneShort} durationInFrames={TICHBORNE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DamShort" component={DamShort} durationInFrames={DAM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DrydockShort" component={DrydockShort} durationInFrames={DRYDOCK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EggnogShort" component={EggnogShort} durationInFrames={EGGNOG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KfcjapanShort" component={KfcjapanShort} durationInFrames={KFCJAPAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="XmasbanShort" component={XmasbanShort} durationInFrames={XMASBAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BellmoveShort" component={BellmoveShort} durationInFrames={BELLMOVE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GroomShort" component={GroomShort} durationInFrames={GROOM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ChimpShort" component={ChimpShort} durationInFrames={CHIMP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="IslandShort" component={IslandShort} durationInFrames={ISLAND_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PalaceShort" component={PalaceShort} durationInFrames={PALACE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ModheraShort" component={ModheraShort} durationInFrames={MODHERA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CoweyesShort" component={CoweyesShort} durationInFrames={COWEYES_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
