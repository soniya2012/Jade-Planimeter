/**
 * Level 2 Lighting & Rotating Spotlight Renderer
 * Creates an offscreen darkness mask and punches out the rotating
 * watchtower spotlight cone plus a soft lantern aura around the stylus.
 */

export class LightingRenderer {
  constructor() {
    this.maskCanvas = document.createElement("canvas");
    this.maskCtx = this.maskCanvas.getContext("2d");
  }

  render(mainCtx, width, height, grid, spotlight, planimeter) {
    if (!spotlight) return;

    if (this.maskCanvas.width !== width || this.maskCanvas.height !== height) {
      this.maskCanvas.width = width;
      this.maskCanvas.height = height;
    }

    const mCtx = this.maskCtx;
    const beam = spotlight.getGeometry(grid);
    const stylus = planimeter.visualStylus;

    mCtx.save();
    mCtx.clearRect(0, 0, width, height);

    // 1. Night shroud restricting visibility outside the beam
    mCtx.fillStyle = "rgba(4, 10, 8, 0.78)";
    mCtx.fillRect(0, 0, width, height);

    // 2. Cut out rotating spotlight cone
    mCtx.globalCompositeOperation = "destination-out";

    const coneGrad = mCtx.createRadialGradient(
      beam.x,
      beam.y,
      10,
      beam.x,
      beam.y,
      beam.range
    );
    coneGrad.addColorStop(0, "rgba(0, 0, 0, 0.98)");
    coneGrad.addColorStop(0.75, "rgba(0, 0, 0, 0.85)");
    coneGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    mCtx.fillStyle = coneGrad;
    mCtx.beginPath();
    mCtx.moveTo(beam.x, beam.y);
    mCtx.arc(
      beam.x,
      beam.y,
      beam.range,
      beam.angle - beam.fov * 0.5,
      beam.angle + beam.fov * 0.5
    );
    mCtx.closePath();
    mCtx.fill();

    // 3. Soft personal jade lantern halo around stylus so player always sees adjacent nodes
    const stylusRadius = Math.max(58, grid.cellSize * 1.15);
    const haloGrad = mCtx.createRadialGradient(
      stylus.x,
      stylus.y,
      8,
      stylus.x,
      stylus.y,
      stylusRadius
    );
    haloGrad.addColorStop(0, "rgba(0, 0, 0, 0.88)");
    haloGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    mCtx.fillStyle = haloGrad;
    mCtx.beginPath();
    mCtx.arc(stylus.x, stylus.y, stylusRadius, 0, Math.PI * 2);
    mCtx.fill();

    mCtx.restore();

    // Composite darkness mask onto main canvas
    mainCtx.drawImage(this.maskCanvas, 0, 0);

    // Subtle warm golden rim along the spotlight source
    mainCtx.save();
    mainCtx.fillStyle = "rgba(243, 216, 140, 0.9)";
    mainCtx.strokeStyle = "#cfa248";
    mainCtx.lineWidth = 2;
    mainCtx.beginPath();
    mainCtx.arc(beam.x, beam.y, 6, 0, Math.PI * 2);
    mainCtx.fill();
    mainCtx.stroke();
    mainCtx.restore();
  }
}
