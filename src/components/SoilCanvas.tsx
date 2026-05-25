import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

export function SoilCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const seed = useGameStore((state) => state.seed);
  const soil = useGameStore((state) => state.soil);
  const status = useGameStore((state) => state.status);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;

    ctx.clearRect(0, 0, width, height);

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#8D6E63');
    gradient.addColorStop(0.33, '#795548');
    gradient.addColorStop(0.66, '#6D4C41');
    gradient.addColorStop(1, '#5D4037');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const waterOpacity = soil.waterContent / 100 * 0.4;
    ctx.fillStyle = `rgba(100, 181, 246, ${waterOpacity})`;
    for (let i = 0; i < 20; i++) {
      const x = (width / 20) * i + Math.random() * 20;
      const y = Math.random() * height;
      const radius = 3 + Math.random() * 5;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(93, 64, 55, 0.3)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 15; i++) {
      const startX = Math.random() * width;
      const startY = Math.random() * height;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX + 20 - Math.random() * 40, startY + 30);
      ctx.stroke();
    }

    const seedBaseWidth = 50;
    const seedBaseHeight = 35;
    const seedScale = seed.volume;
    const seedWidth = seedBaseWidth * seedScale;
    const seedHeight = seedBaseHeight * seedScale;

    ctx.save();
    ctx.translate(centerX, centerY);

    const seedGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, seedWidth / 2);
    seedGradient.addColorStop(0, '#8D6E63');
    seedGradient.addColorStop(0.7, '#6D4C41');
    seedGradient.addColorStop(1, '#5D4037');

    ctx.fillStyle = seedGradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, seedWidth / 2, seedHeight / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-seedWidth / 6, -seedHeight / 6, seedWidth / 4, seedHeight / 4, -0.3, 0, Math.PI * 2);
    ctx.stroke();

    if (seed.germinationStage > 0.3) {
      const crackProgress = Math.min(1, (seed.germinationStage - 0.3) / 0.4);
      ctx.strokeStyle = `rgba(139, 69, 19, ${crackProgress})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-seedWidth / 4, seedHeight / 3);
      ctx.lineTo(seedWidth / 4, seedHeight / 3 - 5 * crackProgress);
      ctx.stroke();
    }

    if (seed.germinationStage > 0.5 && seed.radicleLength > 0) {
      const radicleLength = seed.radicleLength;
      const radicleWidth = 6;

      const radicleGradient = ctx.createLinearGradient(0, seedHeight / 2, 0, seedHeight / 2 + radicleLength);
      radicleGradient.addColorStop(0, '#81C784');
      radicleGradient.addColorStop(1, '#4CAF50');

      ctx.fillStyle = radicleGradient;
      ctx.beginPath();
      ctx.moveTo(-radicleWidth / 2, seedHeight / 2);
      ctx.quadraticCurveTo(
        -radicleWidth / 2 + Math.sin(radicleLength / 20) * 5,
        seedHeight / 2 + radicleLength / 2,
        0,
        seedHeight / 2 + radicleLength
      );
      ctx.quadraticCurveTo(
        radicleWidth / 2 + Math.sin(radicleLength / 20) * 5,
        seedHeight / 2 + radicleLength / 2,
        radicleWidth / 2,
        seedHeight / 2
      );
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#388E3C';
      for (let i = 0; i < Math.min(3, Math.floor(radicleLength / 30)); i++) {
        const rootY = seedHeight / 2 + 15 + i * 25;
        ctx.beginPath();
        ctx.moveTo(0, rootY);
        ctx.lineTo(-15 - i * 3, rootY + 15);
        ctx.lineTo(-12 - i * 2, rootY + 15);
        ctx.lineTo(0, rootY + 5);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, rootY);
        ctx.lineTo(15 + i * 3, rootY + 15);
        ctx.lineTo(12 + i * 2, rootY + 15);
        ctx.lineTo(0, rootY + 5);
        ctx.fill();
      }
    }

    if (seed.germinationStage > 0.8 && seed.radicleLength > 40) {
      const shootLength = (seed.germinationStage - 0.8) * 100;
      const shootWidth = 8;

      const shootGradient = ctx.createLinearGradient(0, -seedHeight / 2, 0, -seedHeight / 2 - shootLength);
      shootGradient.addColorStop(0, '#A5D6A7');
      shootGradient.addColorStop(1, '#81C784');

      ctx.fillStyle = shootGradient;
      ctx.beginPath();
      ctx.moveTo(-shootWidth / 2, -seedHeight / 2);
      ctx.quadraticCurveTo(
        -shootWidth / 2,
        -seedHeight / 2 - shootLength / 2,
        0,
        -seedHeight / 2 - shootLength
      );
      ctx.quadraticCurveTo(
        shootWidth / 2,
        -seedHeight / 2 - shootLength / 2,
        shootWidth / 2,
        -seedHeight / 2
      );
      ctx.closePath();
      ctx.fill();

      if (shootLength > 30) {
        ctx.fillStyle = '#66BB6A';
        ctx.beginPath();
        ctx.ellipse(-12, -seedHeight / 2 - shootLength + 10, 10, 5, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(12, -seedHeight / 2 - shootLength + 10, 10, 5, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    const waterBarWidth = 10;
    const waterBarHeight = height - 40;
    const waterBarX = 20;
    const waterBarY = 20;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(waterBarX, waterBarY, waterBarWidth, waterBarHeight);

    const waterFillHeight = (soil.waterContent / 100) * waterBarHeight;
    const waterBarGradient = ctx.createLinearGradient(waterBarX, waterBarY + waterBarHeight - waterFillHeight, waterBarX, waterBarY + waterBarHeight);
    waterBarGradient.addColorStop(0, '#64B5F6');
    waterBarGradient.addColorStop(1, '#1976D2');
    ctx.fillStyle = waterBarGradient;
    ctx.fillRect(waterBarX, waterBarY + waterBarHeight - waterFillHeight, waterBarWidth, waterFillHeight);

    ctx.fillStyle = '#FFF';
    ctx.font = '12px "Noto Sans SC"';
    ctx.fillText('含水量', waterBarX - 5, waterBarY - 5);

    const tempBarX = width - 30;
    const tempBarY = 20;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(tempBarX, tempBarY, waterBarWidth, waterBarHeight);

    const normalizedTemp = (soil.temperature - 0) / 40;
    const tempFillHeight = normalizedTemp * waterBarHeight;
    const tempBarGradient = ctx.createLinearGradient(tempBarX, tempBarY + waterBarHeight, tempBarX, tempBarY);
    tempBarGradient.addColorStop(0, '#42A5F5');
    tempBarGradient.addColorStop(0.5, '#FFEE58');
    tempBarGradient.addColorStop(1, '#EF5350');
    ctx.fillStyle = tempBarGradient;
    ctx.fillRect(tempBarX, tempBarY + waterBarHeight - tempFillHeight, waterBarWidth, tempFillHeight);

    ctx.fillStyle = '#FFF';
    ctx.fillText('温度', tempBarX - 8, tempBarY - 5);

    if (status === 'success') {
      ctx.fillStyle = 'rgba(76, 175, 80, 0.3)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#4CAF50';
      ctx.font = 'bold 24px "Noto Sans SC"';
      ctx.textAlign = 'center';
      ctx.fillText('🌱 萌发成功！', centerX, 50);
    } else if (status === 'failed') {
      ctx.fillStyle = 'rgba(244, 67, 54, 0.3)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#F44336';
      ctx.font = 'bold 24px "Noto Sans SC"';
      ctx.textAlign = 'center';
      ctx.fillText('❌ 萌发失败', centerX, 50);
    }

  }, [seed, soil, status]);

  return (
    <canvas
      ref={canvasRef}
      width={500}
      height={500}
      className="rounded-xl shadow-2xl border-4 border-soil-dark"
    />
  );
}
