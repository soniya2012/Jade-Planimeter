/**
 * Visual Effects & Particle System
 * Renders expanding jade node ripples, golden victory bursts,
 * stone impact sparks, and drifting garden motes.
 */

export class EffectsManager {
  constructor() {
    this.particles = [];
    this.ripples = [];
    this.motes = Array.from({ length: 22 }, (_, i) => ({
      xNorm: ((i * 37) % 100) / 100,
      yNorm: ((i * 53) % 100) / 100,
      speed: 0.015 + (i % 5) * 0.005,
      drift: i * 1.3,
      size: 1.5 + (i % 3) * 0.8,
    }));
  }

  clear() {
    this.particles = [];
    this.ripples = [];
  }

  spawnNodeRipple(x, y, color = "#7be0be") {
    this.ripples.push({
      x,
      y,
      radius: 6,
      maxRadius: 34,
      life: 0.45,
      maxLife: 0.45,
      color,
    });
    this.spawnBurst(x, y, 8, color, 58);
  }

  spawnBurst(x, y, count = 12, color = "#f3d88c", maxSpeed = 110) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = maxSpeed * (0.45 + Math.random() * 0.65);
      const life = 0.45 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: 2.2 + Math.random() * 2.4,
        color,
      });
    }
  }

  spawnVictoryCelebration(cx, cy) {
    this.spawnNodeRipple(cx, cy, "#f3d88c");
    this.spawnBurst(cx, cy, 24, "#f3d88c", 160);
    this.spawnBurst(cx, cy, 18, "#4bc9a1", 125);
  }

  update(dt) {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.ripples.splice(i, 1);
      } else {
        const t = 1 - r.life / r.maxLife;
        r.radius = 6 + (r.maxRadius - 6) * t;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);
      }
    }
  }

  renderAmbient(ctx, width, height, time) {
    ctx.save();
    for (const m of this.motes) {
      const yProgress = (m.yNorm - time * m.speed) % 1;
      const y = (yProgress < 0 ? yProgress + 1 : yProgress) * height;
      const x =
        ((m.xNorm * width + Math.sin(time * 0.8 + m.drift) * 18) + width) %
        width;
      const alpha = 0.14 + Math.sin(time * 2 + m.drift) * 0.08;

      ctx.fillStyle = `rgba(243, 216, 140, ${Math.max(0.05, alpha)})`;
      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderForeground(ctx) {
    ctx.save();

    for (const r of this.ripples) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
