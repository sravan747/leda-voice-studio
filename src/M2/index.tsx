import React from 'react';
import {Composition} from 'remotion';
import {FPS, M2Video, TOTAL_FRAMES} from './Video';

/** Add ONE line inside <RemotionRoot> in src/Root.tsx:  <M2Composition /> */
export const M2Composition: React.FC = () => (
  <Composition id="MirrorFace" component={M2Video} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
);
