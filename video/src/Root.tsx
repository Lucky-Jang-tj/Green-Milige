import React from 'react';
import {Composition} from 'remotion';
import {Trailer, TRAILER_FRAMES} from './Trailer';
import {Process, PROCESS_FRAMES} from './Process';

export const Root: React.FC = () => (
  <>
    <Composition id="Trailer" component={Trailer} durationInFrames={TRAILER_FRAMES} fps={30} width={1280} height={720} />
    <Composition id="Process" component={Process} durationInFrames={PROCESS_FRAMES} fps={30} width={1280} height={720} />
  </>
);
