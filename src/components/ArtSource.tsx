import { useRef, useState } from 'react';
import type { SilhouetteId } from '../types';
import { SilhouetteSvg } from './Icons';
import { PhotoSource } from './PhotoSource';
import { makeArt, readArt, type Art, type ReadArt } from '../lib/art';
import { drawPortrait } from '../lib/photo';

const NOT_KEPT =
  'This browser has no room to keep the video. Once you close the page, only a photo from it is left.';

/** The form itself, and the two steps that open on top of it to give it a photo or a video. */
export type ArtStep = 'form' | 'source' | 'generate';

/**
 * The photo or video in the form for a character or a persona. `step` is anything
 * else while neither the form nor its photo steps are open.
 */
export function useArt(step: string, onStep: (step: 'form') => void, maxSide?: number) {
  const [art, setArt] = useState<Art | null>(null);
  const [isReading, setIsReading] = useState(false);
  /** What is wrong with a photo or video, and the sheet that says so. */
  const [problem, setProblem] = useState<{ at: string; text: string } | null>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  /** Goes up with each photo or video and when the form is left, so a slow file cannot land after either. */
  const reading = useRef(0);

  const start = (from: Art | null) => {
    reading.current += 1;
    setIsReading(false);
    setArt(from);
    setProblem(null);
  };

  const wear = ({ art, isKept }: ReadArt) => {
    start(art);
    if (!isKept) setProblem({ at: 'form', text: NOT_KEPT });
  };

  const takeFile = async (file: File) => {
    const run = ++reading.current;
    setProblem(null);
    setIsReading(true);
    const read = await readArt(file, maxSide);
    if (run !== reading.current) return;
    if ('problem' in read) {
      setIsReading(false);
      setProblem({ at: stepRef.current, text: read.problem });
      return;
    }
    wear(read);
    if (stepRef.current === 'source') onStep('form');
  };

  return {
    art,
    isReading,
    start,
    wear,
    takeFile,
    clearProblem: () => setProblem(null),
    say: (text: string) => setProblem({ at: 'form', text }),
    problemAt: (at: ArtStep) => (problem?.at === at ? problem.text : ''),
  };
}

interface ArtSourceProps {
  /** Tells the sheets of the two forms apart. */
  name: 'character' | 'persona';
  title: string;
  step: 'closed' | 'source' | 'generate';
  form: ReturnType<typeof useArt>;
  silhouette: SilhouetteId;
  isDesktop: boolean;
  gems: number;
  describeLabel: string;
  /** Longest side kept from a photo. */
  maxSide?: number;
  onStep: (step: ArtStep) => void;
  onNeedGems: () => void;
  onPay: (cost: number) => void;
}

/** Where the photo or video of a character or a persona comes from: the visitor's library, or Generate. */
export function ArtSource({
  name,
  title,
  step,
  form,
  silhouette,
  isDesktop,
  gems,
  describeLabel,
  maxSide,
  onStep,
  onNeedGems,
  onPay,
}: ArtSourceProps) {
  const [generates, setGenerates] = useState<'image' | 'video'>('image');
  const take = (read: ReadArt) => {
    form.wear(read);
    onStep('form');
  };

  return (
    <PhotoSource
      step={step}
      name={name}
      source={{
        title,
        isDesktop,
        isReading: form.isReading,
        problem: form.problemAt('source'),
        onFile: form.takeFile,
        onGenerate: (kind) => {
          setGenerates(kind);
          onStep('generate');
        },
      }}
      gems={gems}
      describeLabel={describeLabel}
      placeholder="Woman in her late 20s, short black bob, leather jacket, rooftop bar at night"
      slotArt={<SilhouetteSvg id={silhouette} />}
      maxSide={maxSide}
      draw={() => drawPortrait(silhouette)}
      onStepChange={(next) => onStep(next === 'closed' ? 'form' : next)}
      onNeedGems={onNeedGems}
      onPay={onPay}
      onPhoto={(photo) => take({ art: { photo }, isKept: true })}
      video={
        generates === 'video'
          ? {
              make: async (reference, _description, signal) => {
                // Without a reference it films the photo the form has.
                const src = form.art?.photo ?? drawPortrait(silhouette);
                if (!reference && !src) throw new Error('nothing to film');
                return makeArt(reference ?? (src ? { src } : undefined), [], signal, maxSide);
              },
              onVideo: take,
            }
          : undefined
      }
    />
  );
}
