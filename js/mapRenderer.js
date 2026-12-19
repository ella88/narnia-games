// Infinite Illustrated Narnia Parchment Sea Chart & Live Corner Minimap
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  REGIONS,
  RIVER_PATH,
  SOUTH_STREAM,
  BRIDGES,
  TRAILS,
  LANDMARKS,
  TREASURES,
  CHIMES,
  BRAZIERS,
  NPCS,
  MAINLAND_KEYS,
  MAINLAND_LAIRS,
  getShorelineX
} from './worldData.js';
import { getIslandsInRect, getIslandRadiusAtAngle, getSeaHazardsInRect, getSeaSerpentsInRect } from './infiniteIslands.js';

export const FOG_CELL_SIZE = 75;

export function fogKey(wx, wy) {
  return `${Math.floor(wx / FOG_CELL_SIZE)},${Math.floor(wy / FOG_CELL_SIZE)}`;
}

export class MapRenderer {
  constructor(props) {
    this.props = props;
    // Pre-render static Mainland Narnia parchment layer (transparent outside mainland coast!)
    this.baseCanvas = document.createElement('canvas');
    this.baseCanvas.width = 1440;
    this.baseCanvas.height = 1040;
    this.scaleX = this.baseCanvas.width / WORLD_WIDTH;
    this.scaleY = this.baseCanvas.height / WORLD_HEIGHT;
    this.renderMainlandParchment();
  }

  renderMainlandParchment() {
    const ctx = this.baseCanvas.getContext('2d');
    const W = this.baseCanvas.width;
    const H = this.baseCanvas.height;
    const sx = this.scaleX;
    const sy = this.scaleY;

    ctx.clearRect(0, 0, W, H);

    // Clip cleanly to Mainland Narnia shape so it blends naturally into the infinite parchment sea!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(getShorelineX(0) * sx, 0);
    for (let y = 0; y <= WORLD_HEIGHT; y += 30) {
      ctx.lineTo(getShorelineX(y) * sx, y * sy);
    }
    ctx.lineTo(0, H);
    ctx.closePath();

    // Warm aged parchment base on mainland
    const bgGrad = ctx.createRadialGradient(W * 0.42, H * 0.5, 60, W * 0.45, H * 0.5, W * 0.65);
    bgGrad.addColorStop(0, '#f7eccf');
    bgGrad.addColorStop(0.7, '#ebd9ae');
    bgGrad.addColorStop(1, '#dfc896');
    ctx.fillStyle = bgGrad;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Region watercolor washes
    for (const r of REGIONS) {
      ctx.save();
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = r.mapColor;
      ctx.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy);
      ctx.restore();
    }

    // Great River & South Stream
    const drawWaterPath = (pts) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#6b573c';
      ctx.lineWidth = pts[0].width * sx * 0.56 + 3.5;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * sx, p.y * sy) : ctx.lineTo(p.x * sx, p.y * sy)));
      ctx.stroke();

      ctx.strokeStyle = '#80bdd0';
      ctx.lineWidth = pts[0].width * sx * 0.56;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 10]);
      ctx.stroke();
      ctx.restore();
    };
    drawWaterPath(SOUTH_STREAM);
    drawWaterPath(RIVER_PATH);

    // Dotted Explorer Trails
    ctx.save();
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const trail of TRAILS) {
      ctx.beginPath();
      trail.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * sx, p.y * sy) : ctx.lineTo(p.x * sx, p.y * sy)));
      ctx.stroke();
    }
    ctx.restore();

    // Bridges
    for (const b of BRIDGES) {
      ctx.save();
      ctx.translate(b.x * sx, b.y * sy);
      ctx.rotate(b.angle);
      ctx.fillStyle = '#a46936';
      ctx.strokeStyle = '#4e2f16';
      ctx.lineWidth = 1.6;
      const bw = b.w * sx * 0.85;
      const bh = b.h * sy * 0.65;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
      ctx.restore();
    }

    // Mini hand-drawn trees
    for (let i = 0; i < this.props.trees.length; i += 2) {
      const t = this.props.trees[i];
      const tx = t.x * sx;
      const ty = t.y * sy;
      if (t.kind === 'ice_crystal') {
        ctx.fillStyle = 'rgba(130, 195, 230, 0.72)';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 7); ctx.lineTo(tx + 4, ty + 2); ctx.lineTo(tx - 4, ty + 2);
        ctx.closePath();
        ctx.fill();
      } else if (t.kind === 'palm') {
        ctx.fillStyle = '#5c9347';
        ctx.beginPath();
        ctx.arc(tx, ty - 4, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (t.kind === 'snow_pine' || t.kind === 'pine') {
        ctx.fillStyle = t.kind === 'snow_pine' ? 'rgba(115, 155, 145, 0.65)' : 'rgba(72, 125, 76, 0.65)';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 7); ctx.lineTo(tx + 4.5, ty + 3); ctx.lineTo(tx - 4.5, ty + 3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = t.kind === 'golden_tree' ? 'rgba(205, 155, 58, 0.65)' : 'rgba(92, 142, 72, 0.6)';
        ctx.beginPath();
        ctx.arc(tx, ty - 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Mountain doodles in far northwest
    ctx.strokeStyle = 'rgba(92, 74, 54, 0.55)';
    ctx.fillStyle = 'rgba(245, 248, 255, 0.65)';
    ctx.lineWidth = 1.8;
    const peaks = [[120, 110], [210, 95], [310, 118], [415, 92], [520, 115], [840, 102], [950, 90]];
    for (const [px, py] of peaks) {
      const mx = px * sx;
      const my = py * sy;
      ctx.beginPath();
      ctx.moveTo(mx - 22, my + 16); ctx.lineTo(mx, my - 18); ctx.lineTo(mx + 22, my + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Region Names
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const r of REGIONS) {
      const lx = r.labelX * sx;
      const ly = r.labelY * sy;
      ctx.font = 'bold 20px Georgia, "Times New Roman", serif';
      ctx.fillStyle = 'rgba(255, 248, 228, 0.72)';
      ctx.fillText(r.name.toUpperCase(), lx + 1.5, ly + 1.5);
      ctx.fillStyle = '#5c3c1e';
      ctx.fillText(r.name.toUpperCase(), lx, ly);
    }

    ctx.restore();

    // Ink outline around Mainland Narnia coastline
    ctx.strokeStyle = '#6c5134';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  drawCompassRose(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(248, 236, 206, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6c4723';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(Math.PI / 4 + i * (Math.PI / 2));
      ctx.fillStyle = '#a87d45';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62); ctx.lineTo(r * 0.13, 0); ctx.lineTo(0, r * 0.62); ctx.lineTo(-r * 0.13, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * (Math.PI / 2));
      ctx.fillStyle = i === 0 ? '#b22222' : '#5b391a';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9); ctx.lineTo(r * 0.17, 0); ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = i === 0 ? '#e04f3e' : '#d5a853';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9); ctx.lineTo(-r * 0.17, 0); ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#4c2d12';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -r - 10);
    ctx.fillText('S', 0, r + 11);
    ctx.fillText('E', r + 10, 1);
    ctx.fillText('W', -r - 11, 1);
    ctx.restore();
  }

  // Shared helper: render the infinite parchment sea + Mainland + Infinite Islands into any map viewport!
  renderSeaChartViewport(ctx, W, H, viewCx, viewCy, zoom, state, time, isMini) {
    const worldW = W / zoom;
    const worldH = H / zoom;
    const minX = viewCx - worldW / 2;
    const minY = viewCy - worldH / 2;
    const maxX = minX + worldW;
    const maxY = minY + worldH;

    const toX = (wx) => (wx - minX) * zoom;
    const toY = (wy) => (wy - minY) * zoom;

    // 1. Vintage Parchment Sea Background
    const seaGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.8);
    seaGrad.addColorStop(0, '#9bd0d8');
    seaGrad.addColorStop(0.55, '#82bcc9');
    seaGrad.addColorStop(1, '#68a4b7');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle nautical latitude/longitude lines across infinite sea
    const gridWorld = 690;
    ctx.save();
    ctx.strokeStyle = 'rgba(72, 102, 114, 0.16)';
    ctx.lineWidth = 1;
    const gx0 = Math.floor(minX / gridWorld) * gridWorld;
    const gy0 = Math.floor(minY / gridWorld) * gridWorld;
    for (let gx = gx0; gx <= maxX; gx += gridWorld) {
      const sx = toX(gx);
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke();
    }
    for (let gy = gy0; gy <= maxY; gy += gridWorld) {
      const sy = toY(gy);
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(W, sy); ctx.stroke();
    }

    // Subtle hand-drawn parchment wave ticks
    ctx.strokeStyle = 'rgba(255, 252, 240, 0.32)';
    ctx.lineWidth = 1.4;
    const wStep = 460;
    const wx0 = Math.floor(minX / wStep) * wStep;
    const wy0 = Math.floor(minY / wStep) * wStep;
    for (let wx = wx0; wx <= maxX; wx += wStep) {
      for (let wy = wy0; wy <= maxY; wy += wStep) {
        const px = toX(wx);
        const py = toY(wy);
        ctx.beginPath();
        ctx.moveTo(px - 10, py);
        ctx.quadraticCurveTo(px - 4, py - 3.5, px, py);
        ctx.quadraticCurveTo(px + 4, py - 3.5, px + 10, py);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 2. Mainland Narnia Base Parchment Layer (if in viewport)
    if (maxX > 0 && minX < WORLD_WIDTH && maxY > 0 && minY < WORLD_HEIGHT) {
      const dx = toX(0);
      const dy = toY(0);
      const dw = WORLD_WIDTH * zoom;
      const dh = WORLD_HEIGHT * zoom;
      ctx.drawImage(this.baseCanvas, dx, dy, dw, dh);
    }

    // 2.5 The Clashing Rocks (Symplegades) & Charybdis Whirlpools live on the Aegean Sea Chart!
    const totalTreasures = state.collectedTreasures.length + state.collectedIslandTreasures.length;
    const hazards = getSeaHazardsInRect(minX, minY, maxX, maxY, time);

    // Vintage Aegean Sea cartography title
    if (!isMini && zoom >= 0.1) {
      const seaLabelX = toX(4300);
      const seaLabelY = toY(1380);
      if (seaLabelX > -200 && seaLabelX < W + 200 && seaLabelY > -100 && seaLabelY < H + 100) {
        ctx.save();
        ctx.font = 'italic bold 22px Georgia, serif';
        ctx.fillStyle = 'rgba(38, 69, 86, 0.42)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('T H E   A E G E A N   S E A', seaLabelX, seaLabelY);
        ctx.restore();
      }
    }

    for (const wp of hazards.whirlpools) {
      const wx = toX(wp.x);
      const wy = toY(wp.y);
      ctx.save();
      ctx.strokeStyle = 'rgba(224, 248, 255, 0.72)';
      ctx.lineWidth = isMini ? 1.5 : 2;
      ctx.beginPath();
      ctx.arc(wx, wy, Math.max(5, wp.radius * zoom * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = isMini ? '9px sans-serif' : '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🌀', wx, wy);
      ctx.restore();
    }
    const labeledPairs = new Set();
    for (const m of hazards.movers) {
      const mx = toX(m.x);
      const my = toY(m.y);
      const mr = Math.max(4.5, m.radius * zoom);
      ctx.save();
      // Jagged basalt rock silhouette on the sea chart!
      ctx.fillStyle = m.closing ? '#fca5a5' : '#64748b';
      ctx.strokeStyle = m.closing ? '#b91c1c' : '#1e293b';
      ctx.lineWidth = isMini ? 1.6 : 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const r = mr * (i % 2 === 0 ? 1.08 : 0.78);
        const px = mx + Math.cos(a) * r;
        const py = my + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isMini && m.isStarterClashing && zoom >= 0.14 && !labeledPairs.has(m.pairId)) {
        labeledPairs.add(m.pairId);
        const lx = toX(m.cx);
        const ly = toY(m.cy) + 26;
        ctx.font = 'bold 10.5px Georgia, serif';
        const lbl = '🪨 Clashing Rocks';
        const tw = ctx.measureText(lbl).width;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
        ctx.fillRect(lx - tw / 2 - 4, ly - 7, tw + 8, 14);
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, lx, ly);
      }
      ctx.restore();
    }

    // 3. Procedural Infinite Islands in View (live drifting + treasure-lock barrier rings!)
    const islands = getIslandsInRect(minX, minY, maxX, maxY, time);
    for (const isl of islands) {
      const discovered = state.discoveredIslands.includes(isl.id);
      const selected = !isMini && state.selectedIslandId === isl.id;
      const locked = totalTreasures < (isl.requiredTreasures || 0);
      const icx = toX(isl.cx);
      const icy = toY(isl.cy);

      ctx.save();
      // Draw drift current track on the Sea Chart so moving islands are immediately visible!
      if (isl.driftAmp > 0 && !isMini) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(isl.homeX - Math.cos(isl.driftAxis) * isl.driftAmp), toY(isl.homeY - Math.sin(isl.driftAxis) * isl.driftAmp));
        ctx.lineTo(toX(isl.homeX + Math.cos(isl.driftAxis) * isl.driftAmp), toY(isl.homeY + Math.sin(isl.driftAxis) * isl.driftAmp));
        ctx.stroke();
        ctx.restore();
      }
      // Draw Magic Barrier Ring on locked bigger islands!
      if (locked) {
        ctx.strokeStyle = 'rgba(147, 51, 234, 0.8)';
        ctx.fillStyle = 'rgba(147, 51, 234, 0.14)';
        ctx.lineWidth = isMini ? 2 : 2.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(icx, icy, (isl.baseRadius + 70) * zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw organic island silhouette on parchment map
      ctx.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const r = getIslandRadiusAtAngle(isl, a) * zoom;
        const px = icx + Math.cos(a) * r;
        const py = icy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      ctx.strokeStyle = discovered ? 'rgba(255, 250, 232, 0.7)' : 'rgba(220, 238, 244, 0.35)';
      ctx.lineWidth = isMini ? 3 : 5;
      ctx.stroke();

      ctx.fillStyle = locked ? 'rgba(196, 181, 253, 0.65)' : discovered ? isl.biome.mapColor : 'rgba(223, 206, 170, 0.65)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#f59e0b' : locked ? '#6b21a8' : discovered ? '#6b4d2b' : 'rgba(110, 88, 58, 0.65)';
      ctx.lineWidth = selected ? 3.5 : 1.8;
      ctx.stroke();

      // Show clear Lock Badge OR Legendary Big Island Emblem!
      if (isl.isLegendary) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = isMini ? 2 : 3.2;
        ctx.stroke();

        ctx.font = isMini ? '11px sans-serif' : '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(locked ? `🔒${isl.requiredTreasures}` : isl.icon, icx, icy - (isMini ? 0 : 4));

        if (!isMini && zoom >= 0.12) {
          ctx.font = 'bold 11.5px Georgia, serif';
          const lbl = `${isl.icon} ${isl.name}`;
          const tw = ctx.measureText(lbl).width;
          const ly = icy + isl.baseRadius * zoom + 13;
          ctx.fillStyle = locked ? 'rgba(59, 7, 100, 0.88)' : 'rgba(255, 249, 232, 0.94)';
          ctx.fillRect(icx - tw / 2 - 5, ly - 8, tw + 10, 16);
          ctx.fillStyle = locked ? '#fde047' : '#581c87';
          ctx.fillText(lbl, icx, ly);
        }
        if (locked) {
          ctx.restore();
          continue;
        }
      } else if (locked) {
        ctx.fillStyle = '#581c87';
        ctx.font = isMini ? 'bold 9px sans-serif' : 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🔒${isl.requiredTreasures}`, icx, icy);
        ctx.restore();
        continue;
      }

      // Draw tiny wooden dock tick on discovered islands
      if (isl.dock && discovered) {
        const dkx = toX(isl.dock.x);
        const dky = toY(isl.dock.y);
        ctx.fillStyle = '#8b5a2b';
        ctx.beginPath();
        ctx.arc(dkx, dky, isMini ? 2.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Island Key (🗝️) & Dragon Lair (🐉) on discovered islands!
      if (discovered) {
        if (isl.key && !state.collectedKeyIds.includes(isl.key.id)) {
          const kx = toX(isl.key.x);
          const ky = toY(isl.key.y);
          ctx.font = isMini ? '10px sans-serif' : '13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🗝️', kx, ky);
        }
        if (isl.lair && !state.defeatedDragons.includes(isl.lair.dragon.id)) {
          const lx = toX(isl.lair.x);
          const ly = toY(isl.lair.y);
          ctx.fillStyle = state.unlockedLairs.includes(isl.lair.id) ? '#dc2626' : '#581c87';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(lx, ly, isMini ? 6.5 : 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = isMini ? '9px sans-serif' : '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🐉', lx, ly + 0.5);
        }
      }

      // Draw Island Treasures (Red X) or Star badge
      const uncollected = isl.treasures.filter(t => !state.collectedIslandTreasures.includes(t.id));
      if (discovered) {
        if (uncollected.length === 0) {
          if (!isMini) {
            ctx.font = '13px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⭐', icx, icy);
          }
        } else {
          for (const tr of uncollected) {
            const tx = toX(tr.x);
            const ty = toY(tr.y);
            ctx.strokeStyle = '#cc1f1f';
            ctx.lineWidth = isMini ? 2.4 : 3.2;
            ctx.lineCap = 'round';
            const s = isMini ? 4 : 6;
            ctx.beginPath();
            ctx.moveTo(tx - s, ty - s); ctx.lineTo(tx + s, ty + s);
            ctx.moveTo(tx + s, ty - s); ctx.lineTo(tx - s, ty + s);
            ctx.stroke();
          }
        }

        // Island name label on full map
        if (!isMini && zoom >= 0.16) {
          ctx.font = 'bold 11px Georgia, serif';
          const tw = ctx.measureText(isl.name).width;
          const ly = icy + isl.baseRadius * zoom + 13;
          ctx.fillStyle = 'rgba(255, 249, 232, 0.88)';
          ctx.fillRect(icx - tw / 2 - 4, ly - 8, tw + 8, 15);
          ctx.fillStyle = '#4a2b0f';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isl.name, icx, ly);
        }
      } else {
        // Mysterious uncharted island "?" marker so he can spot islands to sail to!
        ctx.fillStyle = 'rgba(92, 62, 30, 0.85)';
        ctx.font = isMini ? 'bold 10px Georgia, serif' : 'bold 14px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', icx, icy);
      }

      ctx.restore();
    }

    // 4. Soft Fog of War Veil over Unexplored Mainland Cells
    if (maxX > 0 && minX < WORLD_WIDTH && maxY > 0 && minY < WORLD_HEIGHT) {
      const cStart = Math.max(0, Math.floor(Math.max(0, minX) / FOG_CELL_SIZE));
      const cEnd = Math.min(Math.ceil(WORLD_WIDTH / FOG_CELL_SIZE) - 1, Math.floor(Math.min(WORLD_WIDTH, maxX) / FOG_CELL_SIZE));
      const rStart = Math.max(0, Math.floor(Math.max(0, minY) / FOG_CELL_SIZE));
      const rEnd = Math.min(Math.ceil(WORLD_HEIGHT / FOG_CELL_SIZE) - 1, Math.floor(Math.min(WORLD_HEIGHT, maxY) / FOG_CELL_SIZE));

      ctx.fillStyle = 'rgba(214, 190, 148, 0.46)';
      const cellPx = FOG_CELL_SIZE * zoom;
      for (let r = rStart; r <= rEnd; r++) {
        for (let c = cStart; c <= cEnd; c++) {
          const wx = (c + 0.5) * FOG_CELL_SIZE;
          const wy = (r + 0.5) * FOG_CELL_SIZE;
          if (wx > getShorelineX(Math.max(0, Math.min(WORLD_HEIGHT, wy)))) continue;
          if (!state.fogSet.has(`${c},${r}`)) {
            ctx.fillRect(toX(c * FOG_CELL_SIZE) - 0.5, toY(r * FOG_CELL_SIZE) - 0.5, cellPx + 1, cellPx + 1);
          }
        }
      }
    }

    // 5. Explorer Breadcrumb Trail (walked & sailed path!)
    if (state.trailHistory.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(214, 107, 29, 0.5)';
      ctx.lineWidth = isMini ? 2 : 2.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      state.trailHistory.forEach((p, idx) => {
        const px = toX(p.x);
        const py = toY(p.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    const activeX = state.inBoat ? state.ship.x : state.player.x;
    const activeY = state.inBoat ? state.ship.y : state.player.y;

    // 6. Dashed Route Line to Active Compass Pin
    if (state.waypoint) {
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = isMini ? 2 : 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(toX(activeX), toY(activeY));
      ctx.lineTo(toX(state.waypoint.x), toY(state.waypoint.y));
      ctx.stroke();
      ctx.restore();
    }

    // 7. Mainland Puzzle Chimes, Braziers, NPCs, Landmarks & Royal Treasures
    if (maxX > -200 && minX < WORLD_WIDTH + 200 && maxY > -200 && minY < WORLD_HEIGHT + 200) {
      if (!isMini && state.revealedTreasures.includes('susan_horn') && !state.collectedTreasures.includes('susan_horn')) {
        for (const ch of CHIMES) {
          const cx = toX(ch.x);
          const cy = toY(ch.y);
          const rung = state.chimeProgress >= ch.order;
          ctx.save();
          ctx.fillStyle = rung ? '#22c55e' : ch.color;
          ctx.strokeStyle = '#3b2410';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(ch.label, cx, cy + 0.5);
          ctx.restore();
        }
      }

      if (!isMini && (state.discoveredLandmarks.includes('frozen_spire') || state.tools.includes('lantern')) && !state.collectedTreasures.includes('narnia_crown')) {
        for (const br of BRAZIERS) {
          const bx = toX(br.x);
          const by = toY(br.y);
          const lit = state.litBraziers.includes(br.id);
          ctx.save();
          ctx.fillStyle = lit ? '#f97316' : '#60a5fa';
          ctx.strokeStyle = '#3b2410';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(lit ? '🔥' : '❄️', bx, by);
          ctx.restore();
        }
      }

      if (!isMini) {
        for (const npc of NPCS) {
          const visible = state.fogSet.has(fogKey(npc.x, npc.y)) || state.tools.includes('spyglass') || npc.id === 'tumnus';
          if (!visible) continue;
          const nx = toX(npc.x);
          const ny = toY(npc.y);
          const met = state.talkedNpcs.includes(npc.id);
          ctx.save();
          ctx.fillStyle = met ? '#fef3c7' : '#fde047';
          ctx.strokeStyle = '#5c3c1e';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(nx, ny, 10, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4a2b10';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(met ? '💬' : '!', nx, ny + 0.5);
          ctx.restore();
        }
      }

      // Mainland Keys (🗝️) & Locked Dragon Lairs (🐉)
      for (const kObj of MAINLAND_KEYS) {
        if (state.collectedKeyIds.includes(kObj.id)) continue;
        const kx = toX(kObj.x);
        const ky = toY(kObj.y);
        if (kx < -20 || kx > W + 20 || ky < -20 || ky > H + 20) continue;
        ctx.save();
        ctx.fillStyle = 'rgba(255, 250, 224, 0.9)';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(kx, ky, isMini ? 7 : 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = isMini ? '9px sans-serif' : '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🗝️', kx, ky + 0.5);
        ctx.restore();
      }

      for (const lair of MAINLAND_LAIRS) {
        const defeated = state.defeatedDragons.includes(lair.dragon.id);
        const lx = toX(lair.x);
        const ly = toY(lair.y);
        if (lx < -24 || lx > W + 24 || ly < -24 || ly > H + 24) continue;
        ctx.save();
        ctx.fillStyle = defeated ? '#16a34a' : state.unlockedLairs.includes(lair.id) ? '#dc2626' : '#581c87';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lx, ly, isMini ? 8 : 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = isMini ? '10px sans-serif' : '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(defeated ? '✓' : '🐉', lx, ly + 0.5);
        ctx.restore();
      }

      for (const lm of LANDMARKS) {
        const discovered = state.discoveredLandmarks.includes(lm.id);
        if (isMini && !discovered) continue;
        const lx = toX(lm.x);
        const ly = toY(lm.y);
        if (lx < -24 || lx > W + 24 || ly < -24 || ly > H + 24) continue;
        const selected = !isMini && state.selectedLandmarkId === lm.id;

        ctx.save();
        if (selected) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(lx, ly, 19 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = discovered ? '#fff8e1' : 'rgba(235, 220, 188, 0.72)';
        ctx.strokeStyle = discovered ? '#854d0e' : '#8c765a';
        ctx.lineWidth = discovered ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.arc(lx, ly, isMini ? 8 : discovered ? 13.5 : 10, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.font = isMini ? '10px sans-serif' : discovered ? '14px sans-serif' : '11px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(discovered ? lm.icon : '?', lx, ly + 0.5);

        if (!isMini && discovered && zoom >= 0.22) {
          ctx.font = 'bold 11px Georgia, serif';
          const tw = ctx.measureText(lm.name).width;
          ctx.fillStyle = 'rgba(255, 249, 232, 0.88)';
          ctx.fillRect(lx - tw / 2 - 4, ly + 15, tw + 8, 15);
          ctx.fillStyle = '#45280e';
          ctx.fillText(lm.name, lx, ly + 22.5);
        }
        ctx.restore();
      }

      for (const tr of TREASURES) {
        const found = state.collectedTreasures.includes(tr.id);
        const revealed = state.revealedTreasures.includes(tr.id) || state.tools.includes('spyglass');
        if (!found && !revealed) continue;
        if (isMini && found) continue;

        const tx = toX(tr.x);
        const ty = toY(tr.y);
        if (!isMini && (tx < -24 || tx > W + 24 || ty < -24 || ty > H + 24)) continue;

        ctx.save();
        if (found) {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(tx, ty, 12, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.font = '13px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('⭐', tx, ty + 0.5);
        } else {
          const rx = isMini ? Math.max(10, Math.min(W - 10, tx)) : tx;
          const ry = isMini ? Math.max(10, Math.min(H - 10, ty)) : ty;
          ctx.translate(rx, ry);
          if (!isMini) {
            const pulse = 1 + Math.sin(time * 5.5) * 0.14;
            ctx.scale(pulse, pulse);
            ctx.strokeStyle = '#fff5e0';
            ctx.lineWidth = 7;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.stroke();
          }
          ctx.strokeStyle = '#cc1f1f';
          ctx.lineWidth = isMini ? 2.6 : 4;
          ctx.lineCap = 'round';
          const s = isMini ? 5 : 8;
          ctx.beginPath(); ctx.moveTo(-s, -s); ctx.lineTo(s, s); ctx.moveTo(s, -s); ctx.lineTo(-s, s); ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 8. Ocean-Wide Sea Serpents (live positions for active serpents + sector spawns across the entire sea!)
    const activeById = new Map((state.activeSerpents || []).map(s => [s.id, s]));
    const visibleSerpents = getSeaSerpentsInRect(minX, minY, maxX, maxY);
    for (const def of visibleSerpents) {
      if ((state.defeatedSerpents || []).includes(def.id)) continue;
      const live = activeById.get(def.id);
      const sxPos = live ? live.x : def.homeX;
      const syPos = live ? live.y : def.homeY;
      if (live && live.hp <= 0) continue;
      const rx = toX(sxPos);
      const ry = toY(syPos);
      if (rx < -20 || rx > W + 20 || ry < -20 || ry > H + 20) continue;
      ctx.save();
      ctx.fillStyle = def.isAlpha ? '#991b1b' : '#0f766e';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = def.isAlpha ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(rx, ry, isMini ? (def.isAlpha ? 7.5 : 5.8) : def.isAlpha ? 10.5 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = isMini ? '9px sans-serif' : def.isAlpha ? '12px sans-serif' : '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🐍', rx, ry + 0.5);
      ctx.restore();
    }

    // The Argo Ship Icon (always visible on chart so you never lose your trireme!)
    {
      const sx = toX(state.ship.x);
      const sy = toY(state.ship.y);
      if (sx > -24 && sx < W + 24 && sy > -24 && sy < H + 24) {
        ctx.save();
        ctx.fillStyle = '#1d4ed8';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sx, sy, isMini ? 9 : 14, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.font = isMini ? '11px sans-serif' : '15px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⛵', sx, sy + 0.5);
        ctx.restore();
      }
    }

    // 9. Active Compass Pin Waypoint
    if (state.waypoint) {
      const rawX = toX(state.waypoint.x);
      const rawY = toY(state.waypoint.y);
      const wx = isMini ? Math.max(10, Math.min(W - 10, rawX)) : rawX;
      const wy = isMini ? Math.max(10, Math.min(H - 10, rawY)) : rawY;
      ctx.save();
      if (isMini) {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, 6 + Math.sin(time * 6) * 1.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      } else {
        const bob = Math.sin(time * 6) * 3;
        ctx.translate(wx, wy + bob);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath(); ctx.ellipse(0, 6 - bob, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.quadraticCurveTo(-11, -9, -11, -16);
        ctx.arc(0, -16, 11, Math.PI, 0);
        ctx.quadraticCurveTo(11, -9, 0, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.arc(0, -16, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 10. Player Position Arrow (when on foot, or halo around ship when sailing!)
    const px = toX(activeX);
    const py = toY(activeY);
    ctx.save();
    ctx.translate(px, py);
    const halo = (isMini ? 11 : 17) + Math.sin(time * 4.5) * 3;
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.6)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, halo, 0, Math.PI * 2);
    ctx.stroke();

    if (!state.inBoat) {
      ctx.rotate(state.player.facingAngle);
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      const sz = isMini ? 0.72 : 1;
      ctx.beginPath();
      ctx.moveTo(12 * sz, 0);
      ctx.lineTo(-8 * sz, -7.5 * sz);
      ctx.lineTo(-4.5 * sz, 0);
      ctx.lineTo(-8 * sz, 7.5 * sz);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // 11. Decorative Compass Rose & Frame
    if (!isMini) {
      this.drawCompassRose(ctx, 74, H - 74, 44);
      ctx.strokeStyle = '#6c4723';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
    } else {
      ctx.fillStyle = 'rgba(72, 42, 16, 0.85)';
      ctx.beginPath(); ctx.arc(W / 2, 12, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 10px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('N', W / 2, 12.5);
    }
  }

  renderFullMap(canvas, state, time) {
    const ctx = canvas.getContext('2d');
    this.renderSeaChartViewport(
      ctx,
      canvas.width,
      canvas.height,
      state.mapView.cx,
      state.mapView.cy,
      state.mapView.zoom,
      state,
      time,
      false
    );
  }

  renderMinimap(canvas, state, time) {
    const ctx = canvas.getContext('2d');
    const px = state.inBoat ? state.ship.x : state.player.x;
    const py = state.inBoat ? state.ship.y : state.player.y;
    // Zoom wider when sailing so you can easily spot nearby infinite islands on the minimap!
    const zoom = state.inBoat ? 0.088 : 0.155;
    this.renderSeaChartViewport(ctx, canvas.width, canvas.height, px, py, zoom, state, time, true);
  }
}
