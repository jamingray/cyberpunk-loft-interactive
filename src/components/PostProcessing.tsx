import { EffectComposer, Bloom, N8AO, Vignette } from '@react-three/postprocessing';

export function PostProcessing() {
  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={0.45} intensity={1.8} distanceFalloff={0.8} halfRes />
      <Bloom mipmapBlur luminanceThreshold={1.1} intensity={0.6} radius={0.68} />
      <Vignette eskil={false} offset={0.22} darkness={0.55} />
    </EffectComposer>
  );
}
