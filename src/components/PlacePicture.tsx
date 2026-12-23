import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import { PhotoSource, type PhotoStep } from './PhotoSource';
import { sceneColors } from '../lib/describeStyle';
import { pickMedia, useFileDrop } from '../lib/fileDrop';
import { BACKGROUND_SIDE, drawBackdrop, readPhoto } from '../lib/photo';

interface PlacePictureProps {
  step: PhotoStep;
  title: string;
  isDesktop: boolean;
  gems: number;
  onStepChange: (step: PhotoStep) => void;
  onNeedGems: () => void;
  onPay: (cost: number) => void;
  onPicture: (src: string) => void;
}

/** Where the picture of a chat's background comes from. */
export function PlacePicture({
  step,
  title,
  isDesktop,
  gems,
  onStepChange,
  onNeedGems,
  onPay,
  onPicture,
}: PlacePictureProps) {
  const [isReading, setIsReading] = useState(false);
  const [problem, setProblem] = useState('');
  /** Goes up with each file and when the sheet is left, so a slow file cannot land after either. */
  const reading = useRef(0);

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
    const photo = await readPhoto(file, BACKGROUND_SIDE).catch(() => null);
    if (run !== reading.current) return;
    setIsReading(false);
    if (photo) onPicture(photo);
    else setProblem('That file could not be opened. Try a JPG or PNG.');
  };

  useFileDrop(step === 'source', (files) => void takeFile(pickMedia(files)));

  return (
    <PhotoSource
      step={step}
      name="place"
      source={{
        title,
        isDesktop,
        isReading,
        problem,
        onlyPhotos: true,
        onFile: takeFile,
        onGenerate: () => onStepChange('generate'),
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
      onPhoto={onPicture}
    />
  );
}
