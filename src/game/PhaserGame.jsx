import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import WorldScene from './scenes/WorldScene.js';

// Phaser oyununu bir React bileşenine gömer
export default function PhaserGame() {
  const hostRef = useRef(null);

  useEffect(() => {
    let game = null;
    let cancelled = false;

    const start = () => {
      if (cancelled || !hostRef.current) return;
      const isMobile =
        window.matchMedia?.('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        /Android|iPhone|iPad/i.test(navigator.userAgent);
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: hostRef.current,
        backgroundColor: '#070a06',
        pixelArt: true, // bulanıksız piksel sanat
        roundPixels: true,
        antialias: false,
        render: {
          pixelArt: true,
          antialias: false,
          roundPixels: true,
          powerPreference: 'high-performance',
          transparent: false,
        },
        physics: { default: 'arcade', arcade: { debug: false } },
        scale: {
          mode: Phaser.Scale.RESIZE,
          width: '100%',
          height: '100%',
          zoom: 1, // Mobilde 3x-4x DPR çarpanını 1 ile sınırla (4K render engeli)
          autoRound: true,
        },
        fps: { target: isMobile ? 60 : 60, forceSetTimeOut: false },
        input: { activePointers: 3 },
        scene: [WorldScene],
      });
    };

    // Piksel yazı tipinin yüklenmesini bekle (Phaser yazıları için)
    const fontReady = document.fonts?.load ? document.fonts.load('16px "Pixelify Sans"') : Promise.resolve();
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 1500))]).finally(start);

    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, []);

  return <div ref={hostRef} className="phaser-host" />;
}
