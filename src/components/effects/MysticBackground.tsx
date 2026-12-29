import { FloatingParticles } from './FloatingParticles';
import { FloatingButterflies } from './FloatingButterflies';
import { FloatingMushrooms } from './FloatingMushrooms';
import { useLightMode } from '@/lib/lightMode';

export const MysticBackground = () => {
  // Modo ligero (diagnóstico): se mantiene la imagen de fondo, sin partículas.
  const light = useLightMode();
  return (
    <>
      {/* Background Image */}
      <div 
        className="fixed inset-0 z-[-1]"
        style={{
          backgroundImage: `url(${import.meta.env.BASE_URL}mystic-forest-bg.jpg)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {/* Subtle overlay for better contrast */}
        <div className="absolute inset-0 bg-black/20" />
      </div>
      
      {/* Visual Effects */}
      {!light && (
        <>
          <FloatingParticles />
          <FloatingButterflies />
          <FloatingMushrooms />
        </>
      )}
    </>
  );
};
