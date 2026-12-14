import { MyComposition } from "./Composition";
import { Composition } from "remotion";
import { ChannelIcon } from "./Icon";
import { ChannelBanner } from "./Banner";
import { TileSheet } from "./TileSheet";
import { GenericQuizComposition } from "./Quiz";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <GenericQuizComposition />
      <Composition id="Icon" component={ChannelIcon} durationInFrames={1} fps={30} width={800} height={800} />
      <Composition id="Banner" component={ChannelBanner} durationInFrames={1} fps={30} width={2560} height={1440} />
      <Composition id="TileSheet" component={TileSheet} durationInFrames={1} fps={30} width={1000} height={680} />
    </>
  );
};
