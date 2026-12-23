import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import { PhotoSource, type PhotoStep } from './PhotoSource';
import { makeArt, readArt, type ReadArt } from '../lib/art';
import { sceneColors } from '../lib/describeStyle';
import { pickMedia, useFileDrop } from '../lib/fileDrop';
import { BACKGROUND_SIDE, drawBackdrop } from '../lib/photo';

interface PlacePictureProps {
  step: PhotoStep;
  title: string;
  isDesktop: boolean;
  gems: number;
  /** While closed, a file dropped on the backgrounds of New chat or Edit chat goes to the one it lands on, or a new one. */
  takesDrops: boolean;
  onDropOn: (id?: string) => void;
  onStepChange: (step: PhotoStep) => void;
  onNeedGems: () => void;
  onPay: (cost: number) => void;
  onPicture: (read: ReadArt) => void;
}

/** Where the photo or video of a chat's background comes from. */
export function PlacePicture({
  step,
  title,
  isDesktop,
  gems,
  takesDrops,
  onDropOn,
  onStepChange,
  onNeedGems,
  onPay,
  onPicture,
}: PlacePictureProps) {
  const [isReading, setIsReading] = useState(false);
  const [problem, setProblem] = useState('');
  const [generates, setGenerates] = useState<'image' | 'video'>('image');
  /** Goes up with each file and when the sheet is left, so a slow file cannot land after either. */
  const reading = useRef(0);
  /** What it is for can still change once a dropped file is being read. */
  const give = useRef(onPicture);
  give.current = onPicture;

  useEffect(() => {
    if (step === 'source') return;
    reading.current += 1;
    setIsReading(false);
    setProblem('');
  }, [step]);

  const takeFile = async (file: File) => {
    const run = ++reading.current;
    setProblem('');
    setIsReading(true);
    const read = await readArt(file, 'place');
    if (run !== reading.current) return;
    setIsReading(false);
    if ('problem' in read) setProblem(read.problem);
    else give.current(read);
  };

  useFileDrop(step === 'source' || (step === 'closed' && takesDrops), (files, at) => {
    if (step === 'closed') {
      const row = at?.closest('.place-row');
      if (!row) return;
      // The sheet shows that the file is being opened, and what is wrong with it.
      onDropOn(at?.closest<HTMLElement>('[data-place]')?.dataset.place);
    }
    void takeFile(pickMedia(files));
  });

  return (
    <PhotoSource
      step={step}
      name="place"
      source={{
        title,
        isDesktop,
        isReading,
        problem,
        onFile: takeFile,
        onGenerate: (kind) => {
          setGenerates(kind);
          onStepChange('generate');
        },
      }}
      gems={gems}
      describeLabel="Describe it"
      placeholder="Rainy city street at night, neon signs, soft blur"
      slotArt={<Icon name="image" />}
      maxSide={BACKGROUND_SIDE}
      draw={(description) => drawBackdrop(sceneColors(description))}
      startsEmpty
      onStepChange={onStepChange}
      onNeedGems={onNeedGems}
      onPay={onPay}
      onPhoto={(photo) => onPicture({ art: { photo }, isKept: true })}
      video={
        generates === 'video'
          ? {
              make: (reference, description, signal) =>
                makeArt(reference, sceneColors(description), signal, 'place'),
              onVideo: onPicture,
            }
          : undefined
      }
    />
  );
}
