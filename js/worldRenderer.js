// Lush 2D Storybook Canvas Renderer for Mainland Narnia + Infinite Great Eastern Sea & Islands
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  REGIONS,
  RIVER_PATH,
  SOUTH_STREAM,
  BRIDGES,
  TRAILS,
  LANDMARKS,
  NPCS,
  TREASURES,
  CHIMES,
  BRAZIERS,
  ACORNS,
  MAINLAND_KEYS,
  MAINLAND_LAIRS,
  getShorelineX,
  getRegionAt
} from './worldData.js';
import { getIslandsInRect, getIslandRadiusAtAngle, getSeaHazardsInRect } from './infiniteIslands.js';

export class WorldRenderer {
  constructor(props) {
    this.props = props;
    this.weather = Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.8,
      speed: 0.04 + Math.random() * 0.07,
      drift: Math.random() * Math.PI * 2
    }));
  }

  render(ctx, canvasW, canvasH, state, time) {
    const camX = state.camera.x;
    const camY = state.camera.y;

    ctx.save();
    ctx.translate(-camX, -camY);

    // 1. Infinite Ocean Backdrop (covers entire viewport anywhere in the infinite sea!)
    this.drawInfiniteOcean(ctx, camX, camY, canvasW, canvasH, time);

    // 2. Mainland Narnia Ground, Trails, Rivers & Bridges (only if viewport touches Mainland)
    const seesMainland =
      camX < WORLD_WIDTH + 200 && camX + canvasW > -200 && camY < WORLD_HEIGHT + 200 && camY + canvasH > -200;
    if (seesMainland) {
      this.drawMainlandGround(ctx);
      this.drawTrails(ctx);
      this.drawMainlandWaterAndCoast(ctx, time);
      this.drawBridgesAndPier(ctx);
      this.drawDecor(ctx, this.props.decor, camX, camY, canvasW, canvasH, time);
    }

    // 3. Ocean Whirlpools & Moving Smaller Islands ("Clashing Skerries")
    const totalTreasures = state.collectedTreasures.length + state.collectedIslandTreasures.length;
    const hazards = getSeaHazardsInRect(camX, camY, camX + canvasW, camY + canvasH, time);
    for (const wp of hazards.whirlpools) {
      this.drawWhirlpool(ctx, wp, time);
    }
    this.drawMovingIsletTracks(ctx, hazards.movers);
    for (const m of hazards.movers) {
      this.drawMovingIslet(ctx, m, time);
    }

    // 4. Infinite Procedural & Legendary Big Magic Islands in View
    const visibleIslands = getIslandsInRect(camX, camY, camX + canvasW, camY + canvasH, time);
    for (const isl of visibleIslands) {
      this.drawIslandTerrain(ctx, isl, time, totalTreasures);
      if (isl.isLegendary) this.drawLegendaryMagicFloor(ctx, isl, state, time);
      this.drawDecor(ctx, isl.decor, camX, camY, canvasW, canvasH, time);
    }

    // 4. Click-to-walk / Click-to-sail target ring
    if (state.moveTarget) {
      const pulse = 10 + Math.sin(time * 9) * 4;
      ctx.save();
      ctx.strokeStyle = state.inBoat ? 'rgba(186, 230, 253, 0.92)' : 'rgba(255, 226, 122, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(state.moveTarget.x, state.moveTarget.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Ship Wake Trail in Water
    this.drawShipWake(ctx, state.shipWake);

    // 6. Depth-sorted world objects (Mainland + Infinite Islands + Dawn Treader + Player)
    const drawables = [];
    const pad = 220;
    const inView = (x, y) =>
      x >= camX - pad && x <= camX + canvasW + pad && y >= camY - pad && y <= camY + canvasH + pad;

    if (seesMainland) {
      for (const lm of LANDMARKS) {
        if (lm.id === 'dawn_treader') continue; // The Dawn Treader is now a real sailable ship!
        if (inView(lm.x, lm.y)) {
          drawables.push({ y: lm.y, draw: () => this.drawLandmark(ctx, lm, state, time) });
        }
      }
      for (const t of this.props.trees) {
        if (inView(t.x, t.y)) {
          drawables.push({ y: t.y, draw: () => this.drawTree(ctx, t, time) });
        }
      }
      for (const rk of this.props.rocks) {
        if (inView(rk.x, rk.y)) {
          drawables.push({ y: rk.y, draw: () => this.drawRock(ctx, rk) });
        }
      }
      for (const tr of TREASURES) {
        if (inView(tr.x, tr.y) && !state.collectedTreasures.includes(tr.id)) {
          drawables.push({ y: tr.y, draw: () => this.drawTreasureSpot(ctx, tr, state, time) });
        }
      }
      for (const ch of CHIMES) {
        if (inView(ch.x, ch.y)) {
          drawables.push({ y: ch.y, draw: () => this.drawChime(ctx, ch, state, time) });
        }
      }
      for (const br of BRAZIERS) {
        if (inView(br.x, br.y)) {
          drawables.push({ y: br.y, draw: () => this.drawBrazier(ctx, br, state, time) });
        }
      }
      for (const ac of ACORNS) {
        if (!state.collectedAcorns.includes(ac.id) && inView(ac.x, ac.y)) {
          drawables.push({ y: ac.y, draw: () => this.drawAcorn(ctx, ac, time) });
        }
      }
      for (const npc of NPCS) {
        if (inView(npc.x, npc.y)) {
          drawables.push({ y: npc.y, draw: () => this.drawNPC(ctx, npc, state, time) });
        }
      }
      for (const keyObj of MAINLAND_KEYS) {
        if (!state.collectedKeyIds.includes(keyObj.id) && inView(keyObj.x, keyObj.y)) {
          drawables.push({ y: keyObj.y, draw: () => this.drawLairKey(ctx, keyObj, time) });
        }
      }
      for (const lair of MAINLAND_LAIRS) {
        if (inView(lair.x, lair.y)) {
          drawables.push({ y: lair.y, draw: () => this.drawDragonLair(ctx, lair, state, time) });
        }
      }
    }

    // Infinite Island Objects
    for (const isl of visibleIslands) {
      if (isl.hasRuins && inView(isl.cx, isl.cy)) {
        drawables.push({ y: isl.cy, draw: () => this.drawIslandRuins(ctx, isl) });
      }
      for (const t of isl.trees) {
        if (inView(t.x, t.y)) {
          drawables.push({ y: t.y, draw: () => this.drawTree(ctx, t, time) });
        }
      }
      for (const rk of isl.rocks) {
        if (inView(rk.x, rk.y)) {
          drawables.push({ y: rk.y, draw: () => this.drawRock(ctx, rk) });
        }
      }
      for (const tr of isl.treasures) {
        if (!state.collectedIslandTreasures.includes(tr.id) && inView(tr.x, tr.y)) {
          drawables.push({ y: tr.y, draw: () => this.drawIslandTreasure(ctx, tr, isl, time) });
        }
      }
      for (const ac of isl.acorns) {
        if (!state.collectedAcorns.includes(ac.id) && inView(ac.x, ac.y)) {
          drawables.push({ y: ac.y, draw: () => this.drawAcorn(ctx, ac, time) });
        }
      }
      if (isl.key && !state.collectedKeyIds.includes(isl.key.id) && inView(isl.key.x, isl.key.y)) {
        drawables.push({ y: isl.key.y, draw: () => this.drawLairKey(ctx, isl.key, time) });
      }
      if (isl.extraKey && !state.collectedKeyIds.includes(isl.extraKey.id) && inView(isl.extraKey.x, isl.extraKey.y)) {
        drawables.push({ y: isl.extraKey.y, draw: () => this.drawLairKey(ctx, isl.extraKey, time) });
      }
      if (isl.sunPillars) {
        for (const sp of isl.sunPillars) {
          if (inView(sp.x, sp.y)) drawables.push({ y: sp.y, draw: () => this.drawSunPillar(ctx, sp, state, time) });
        }
      }
      if (isl.beacons) {
        for (const bc of isl.beacons) {
          if (inView(bc.x, bc.y)) drawables.push({ y: bc.y, draw: () => this.drawStarlightBeacon(ctx, bc, state, time) });
        }
      }
      if (isl.lair && inView(isl.lair.x, isl.lair.y)) {
        drawables.push({ y: isl.lair.y, draw: () => this.drawDragonLair(ctx, isl.lair, state, time) });
      }
      if (isl.npc && inView(isl.npc.x, isl.npc.y)) {
        drawables.push({ y: isl.npc.y, draw: () => this.drawNPC(ctx, isl.npc, state, time) });
      }
    }

    // Active Patrolling Sea Serpents!
    for (const srp of state.activeSerpents || []) {
      if (srp.hp > 0 && inView(srp.x, srp.y)) {
        drawables.push({ y: srp.y + 10, draw: () => this.drawSeaSerpent(ctx, srp, time) });
      }
    }

    // Active Dragons in Battle!
    for (const dr of state.activeDragons) {
      if (dr.hp > 0 && inView(dr.x, dr.y)) {
        drawables.push({ y: dr.y + 18, draw: () => this.drawDragon(ctx, dr, time) });
      }
    }

    // The Sailable Dawn Treader Ship!
    if (inView(state.ship.x, state.ship.y)) {
      drawables.push({ y: state.ship.y + 8, draw: () => this.drawDawnTreaderShip(ctx, state, time) });
    }

    // Player (on foot when not aboard the Dawn Treader)
    if (!state.inBoat) {
      drawables.push({ y: state.player.y, draw: () => this.drawPlayer(ctx, state, time) });
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // 7. Playful Frost Whirlwinds (in Frozen Spire)
    if (seesMainland && inView(630, 560)) {
      this.drawWhirlwinds(ctx, state, time);
    }

    // 8. Guiding Firefly & Compass Arrow toward active Waypoint
    if (state.waypoint) {
      this.drawWaypointGuidance(ctx, state, time);
    }

    // 9. Burst & Magic Particles + Combat Effects (Slashes, Meteors, Projectiles, Floating Damage Text)
    this.drawSlashEffects(ctx, state);
    this.drawMeteors(ctx, state.meteors || [], time);
    this.drawProjectiles(ctx, state.projectiles, time);
    this.drawParticles(ctx, state.particles);
    this.drawFloatingTexts(ctx, state.floatingTexts);

    // 10. Floating Interaction Prompt Bubble
    if (state.nearbyInteractable && !state.activeDialogue && !state.mapOpen) {
      this.drawInteractPrompt(ctx, state.nearbyInteractable, time);
    }

    ctx.restore();

    // 10.5 The Dark Island Living Shadow Mist Overlay (banished as you light the 4 Starlight Beacons!)
    this.drawDarkIslandMist(ctx, canvasW, canvasH, state, time);

    // 11. Screen-space ambient snowfall / fireflies / sea sparkles
    this.drawWeather(ctx, canvasW, canvasH, state, time);
  }

  drawInfiniteOcean(ctx, camX, camY, canvasW, canvasH, time) {
    // Rich azure-turquoise Eastern Sea backdrop
    ctx.fillStyle = '#2a85ac';
    ctx.fillRect(camX - 2, camY - 2, canvasW + 4, canvasH + 4);

    // Subtle animated ocean wave arcs across the infinite sea
    const stepX = 140;
    const stepY = 110;
    const startX = Math.floor(camX / stepX) * stepX;
    const startY = Math.floor(camY / stepY) * stepY;

    ctx.save();
    ctx.strokeStyle = 'rgba(214, 245, 255, 0.28)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    for (let gx = startX; gx <= camX + canvasW + stepX; gx += stepX) {
      for (let gy = startY; gy <= camY + canvasH + stepY; gy += stepY) {
        const offset = ((Math.abs(Math.floor(gy / stepY)) % 2) * stepX) / 2;
        const wx = gx + offset + Math.sin(time * 1.4 + gy * 0.01) * 14;
        const wy = gy + Math.cos(time * 1.1 + gx * 0.01) * 5;
        ctx.beginPath();
        ctx.moveTo(wx - 16, wy);
        ctx.quadraticCurveTo(wx - 6, wy - 5, wx, wy);
        ctx.quadraticCurveTo(wx + 6, wy - 5, wx + 16, wy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawMainlandGround(ctx) {
    ctx.save();
    // Clip mainland to its natural eastern shoreline & rectangular north/south/west borders
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(getShorelineX(0), 0);
    for (let y = 0; y <= WORLD_HEIGHT; y += 30) {
      ctx.lineTo(getShorelineX(y), y);
    }
    ctx.lineTo(0, WORLD_HEIGHT);
    ctx.closePath();

    // Shallow turquoise reef rim around mainland coast
    ctx.save();
    ctx.strokeStyle = 'rgba(116, 214, 224, 0.55)';
    ctx.lineWidth = 42;
    ctx.stroke();
    ctx.restore();

    ctx.clip();

    const biomeColors = {
      snow: '#e6f1f7',
      ice: '#cfe4f2',
      snow_meadow: '#c8dfcf',
      meadow: '#82be68',
      forest: '#5f9e59',
      beach: '#eed49b'
    };

    for (const r of REGIONS) {
      ctx.fillStyle = biomeColors[r.biome] || '#82be68';
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }

    // Feathered biome seams
    const g1 = ctx.createLinearGradient(1170, 0, 1340, 0);
    g1.addColorStop(0, 'rgba(230, 241, 247, 0.95)');
    g1.addColorStop(1, 'rgba(130, 190, 104, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(1170, 1150, 170, 1450);

    const g2 = ctx.createLinearGradient(2940, 0, 3090, 0);
    g2.addColorStop(0, 'rgba(130, 190, 104, 0.85)');
    g2.addColorStop(1, 'rgba(238, 212, 155, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(2940, 0, 150, WORLD_HEIGHT);

    // Frozen Spire courtyard
    ctx.fillStyle = 'rgba(182, 219, 242, 0.72)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(630, 560, 225, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stone Table hilltop glow
    const hillGrad = ctx.createRadialGradient(1780, 1545, 30, 1780, 1545, 225);
    hillGrad.addColorStop(0, '#a7d97b');
    hillGrad.addColorStop(1, 'rgba(130, 190, 104, 0)');
    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.arc(1780, 1545, 225, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawTrails(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const trail of TRAILS) {
      ctx.strokeStyle = 'rgba(135, 103, 66, 0.32)';
      ctx.lineWidth = 48;
      ctx.beginPath();
      trail.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(224, 199, 154, 0.76)';
      ctx.lineWidth = 34;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(176, 145, 102, 0.42)';
      ctx.lineWidth = 6;
      ctx.setLineDash([6, 22]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  drawMainlandWaterAndCoast(ctx, time) {
    const drawRiver = (pts) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(110, 146, 150, 0.55)';
      ctx.lineWidth = pts[0].width * 0.62 + 16;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      ctx.strokeStyle = '#4da9c7';
      ctx.lineWidth = pts[0].width * 0.62;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 248, 255, 0.48)';
      ctx.lineWidth = 6;
      ctx.setLineDash([18, 26]);
      ctx.lineDashOffset = -time * 32;
      ctx.stroke();
      ctx.restore();
    };
    drawRiver(SOUTH_STREAM);
    drawRiver(RIVER_PATH);

    // Animated foam along Cair Paravel eastern beach
    ctx.save();
    ctx.beginPath();
    for (let y = 0; y <= WORLD_HEIGHT; y += 30) {
      const wave = Math.sin(time * 2.3 + y * 0.02) * 4;
      const sx = getShorelineX(y) + wave;
      if (y === 0) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.restore();
  }

  drawBridgesAndPier(ctx) {
    for (const b of BRIDGES) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.fillStyle = 'rgba(20, 40, 50, 0.25)';
      ctx.fillRect(-b.w / 2 + 5, -b.h / 2 + 8, b.w, b.h);

      ctx.fillStyle = '#9c6234';
      ctx.strokeStyle = '#5c3618';
      ctx.lineWidth = 3;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);

      ctx.strokeStyle = 'rgba(72, 40, 14, 0.5)';
      ctx.lineWidth = 2;
      for (let px = -b.w / 2 + 14; px < b.w / 2; px += 16) {
        ctx.beginPath();
        ctx.moveTo(px, -b.h / 2);
        ctx.lineTo(px, b.h / 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#734420';
      ctx.fillRect(-b.w / 2, -b.h / 2 - 5, b.w, 8);
      ctx.fillRect(-b.w / 2, b.h / 2 - 3, b.w, 8);
      ctx.restore();
    }

    // Wooden Dawn Treader Pier extending cleanly into the Eastern Sea
    ctx.save();
    ctx.fillStyle = 'rgba(15, 45, 65, 0.28)';
    ctx.fillRect(3172, 1824, 206, 62);
    ctx.fillStyle = '#a36838';
    ctx.strokeStyle = '#593417';
    ctx.lineWidth = 3;
    ctx.fillRect(3168, 1816, 206, 62);
    ctx.strokeRect(3168, 1816, 206, 62);
    ctx.strokeStyle = 'rgba(72, 40, 14, 0.5)';
    for (let px = 3182; px < 3368; px += 16) {
      ctx.beginPath();
      ctx.moveTo(px, 1816);
      ctx.lineTo(px, 1878);
      ctx.stroke();
    }
    // Pier bollards
    ctx.fillStyle = '#5c3416';
    for (const bx of [3210, 3290, 3364]) {
      ctx.beginPath();
      ctx.arc(bx, 1822, 5.5, 0, Math.PI * 2);
      ctx.arc(bx, 1872, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  traceIslandPath(ctx, isl, radiusOffset = 0, waveAmp = 0, time = 0) {
    const steps = 48;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wave = waveAmp ? Math.sin(time * 2.5 + a * 5 + isl.sx) * waveAmp : 0;
      const r = Math.max(20, getIslandRadiusAtAngle(isl, a) + radiusOffset + wave);
      const px = isl.cx + Math.cos(a) * r;
      const py = isl.cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  drawWhirlpool(ctx, wp, time) {
    ctx.save();
    ctx.translate(wp.x, wp.y);
    const outer = ctx.createRadialGradient(0, 0, 12, 0, 0, wp.radius);
    outer.addColorStop(0, 'rgba(10, 42, 74, 0.85)');
    outer.addColorStop(0.55, 'rgba(30, 108, 152, 0.45)');
    outer.addColorStop(1, 'rgba(42, 133, 172, 0)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(0, 0, wp.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(time * 2.8 * wp.spinDir);
    for (let arm = 0; arm < 4; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 2);
      ctx.strokeStyle = 'rgba(219, 246, 255, 0.65)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let t = 0.2; t <= 1; t += 0.08) {
        const a = t * 2.4 * wp.spinDir;
        const r = t * wp.radius * 0.9;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (t === 0.2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawMovingIsletTracks(ctx, movers) {
    const drawnPairs = new Set();
    ctx.save();
    for (const m of movers) {
      if (drawnPairs.has(m.pairId)) continue;
      drawnPairs.add(m.pairId);
      const span = m.maxSep * 0.5;
      ctx.strokeStyle = m.closing ? 'rgba(252, 165, 165, 0.48)' : 'rgba(224, 248, 255, 0.36)';
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 12]);
      ctx.beginPath();
      ctx.moveTo(m.cx - Math.cos(m.axisAngle) * span, m.cy - Math.sin(m.axisAngle) * span);
      ctx.lineTo(m.cx + Math.cos(m.axisAngle) * span, m.cy + Math.sin(m.axisAngle) * span);
      ctx.stroke();
      ctx.setLineDash([]);

      if (m.isStarterClashing) {
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lbl = '⚔️ THE CLASHING ROCKS ⚔️';
        const tw = ctx.measureText(lbl).width + 18;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(m.cx - tw / 2, m.cy - 12, tw, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillText(lbl, m.cx, m.cy);
      }
    }
    ctx.restore();
  }

  drawMovingIslet(ctx, m, time) {
    ctx.save();
    ctx.translate(m.x, m.y);

    // Surging sea-spray wake behind the Clashing Rock as it slams through the Aegean!
    const speed = Math.hypot(m.vx, m.vy);
    if (speed > 5) {
      const wakeAngle = Math.atan2(-m.vy, -m.vx);
      for (let w = 1; w <= 3; w++) {
        ctx.fillStyle = `rgba(224, 248, 255, ${0.46 - w * 0.11})`;
        ctx.beginPath();
        ctx.arc(
          Math.cos(wakeAngle) * (m.radius * 0.55 + w * 24),
          Math.sin(wakeAngle) * (m.radius * 0.55 + w * 24),
          m.radius * (0.66 - w * 0.12),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    // Crashing white & crimson-warned surf around the Symplegades Clashing Rock!
    const foamR = m.radius + 11 + Math.sin(time * 8 + m.phase) * 3.5;
    ctx.fillStyle = m.closing ? 'rgba(248, 113, 113, 0.44)' : 'rgba(186, 238, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, foamR + 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = m.closing ? 'rgba(254, 202, 202, 0.95)' : 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, foamR, 0, Math.PI * 2);
    ctx.stroke();

    // Jagged dark-basalt outer sea-cliff base (Symplegades crag!)
    const traceCrag = (scale, phaseOffset) => {
      ctx.beginPath();
      const verts = 13;
      for (let i = 0; i <= verts; i++) {
        const a = (i / verts) * Math.PI * 2;
        const jag = 0.84 + Math.abs(Math.sin(a * 3.5 + m.phase + phaseOffset)) * 0.24;
        const r = m.radius * scale * jag;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Deep slate cliff shadow & base
    traceCrag(1.02, 0);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.fill();
    ctx.stroke();

    // Mid-level chiseled basalt cliff body
    traceCrag(0.84, 0.55);
    ctx.fillStyle = '#475569';
    ctx.fill();

    // Sunlit rocky upper crest facets
    traceCrag(0.58, 1.1);
    ctx.fillStyle = '#64748b';
    ctx.fill();

    // Sharp dramatic rock ridges & cracks
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-m.radius * 0.45, -m.radius * 0.18);
    ctx.lineTo(0, -m.radius * 0.08);
    ctx.lineTo(m.radius * 0.36, m.radius * 0.28);
    ctx.moveTo(0, -m.radius * 0.08);
    ctx.lineTo(m.radius * 0.28, -m.radius * 0.44);
    ctx.stroke();

    // Ancient broken Greek marble column remnant perched atop the Clashing Rock!
    ctx.save();
    ctx.translate(-m.radius * 0.16, -m.radius * 0.14);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -24, 14, 28);
    ctx.strokeRect(-10, -24, 14, 28);
    ctx.fillRect(-13, 2, 20, 6);
    ctx.strokeRect(-13, 2, 20, 6);
    // Fallen broken marble drum next to it
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(14, 6, 10, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Clear glowing clash chevron showing live slamming direction!
    if (speed > 6) {
      const moveAngle = Math.atan2(m.vy, m.vx);
      ctx.save();
      ctx.rotate(moveAngle);
      ctx.fillStyle = m.closing ? '#ef4444' : '#fde047';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(m.radius * 0.9, 0);
      ctx.lineTo(m.radius * 0.5, -13);
      ctx.lineTo(m.radius * 0.5, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  drawIslandTerrain(ctx, isl, time, totalTreasures = 0) {
    ctx.save();

    // 0. If this island drifts, draw a visible ocean current track & trailing white wake foam!
    if (isl.driftAmp > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(224, 248, 255, 0.38)';
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 14]);
      ctx.beginPath();
      ctx.moveTo(isl.homeX - Math.cos(isl.driftAxis) * isl.driftAmp, isl.homeY - Math.sin(isl.driftAxis) * isl.driftAmp);
      ctx.lineTo(isl.homeX + Math.cos(isl.driftAxis) * isl.driftAmp, isl.homeY + Math.sin(isl.driftAxis) * isl.driftAmp);
      ctx.stroke();
      ctx.setLineDash([]);

      const spd = Math.hypot(isl.vx, isl.vy);
      if (spd > 8) {
        const backA = Math.atan2(-isl.vy, -isl.vx);
        for (let w = 1; w <= 3; w++) {
          ctx.fillStyle = `rgba(224, 248, 255, ${0.34 - w * 0.08})`;
          ctx.beginPath();
          ctx.arc(
            isl.cx + Math.cos(backA) * (isl.baseRadius * 0.65 + w * 42),
            isl.cy + Math.sin(backA) * (isl.baseRadius * 0.65 + w * 42),
            isl.baseRadius * (0.52 - w * 0.09),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 1. Shallow turquoise reef water ring
    this.traceIslandPath(ctx, isl, 28, 3.5, time);
    ctx.fillStyle = 'rgba(94, 204, 219, 0.42)';
    ctx.fill();

    // 2. Animated white ocean foam edge
    this.traceIslandPath(ctx, isl, 6, 3, time);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // 3. Sandy beach shoreline
    this.traceIslandPath(ctx, isl, 0, 0, 0);
    ctx.fillStyle = isl.biome.sandColor;
    ctx.fill();

    // 4. Lush inner island meadow / forest / snow
    this.traceIslandPath(ctx, isl, -34, 0, 0);
    ctx.fillStyle = isl.biome.grassColor;
    ctx.fill();

    // 5. Wooden Landing Pier
    if (isl.dock) {
      ctx.save();
      ctx.translate(isl.dock.x, isl.dock.y);
      ctx.rotate(isl.dock.angle);
      ctx.fillStyle = 'rgba(15, 45, 65, 0.25)';
      ctx.fillRect(-52, -22, 114, 52);
      ctx.fillStyle = '#a36838';
      ctx.strokeStyle = '#593417';
      ctx.lineWidth = 3;
      ctx.fillRect(-56, -24, 114, 48);
      ctx.strokeRect(-56, -24, 114, 48);
      ctx.strokeStyle = 'rgba(72, 40, 14, 0.5)';
      ctx.lineWidth = 2;
      for (let px = -44; px < 52; px += 14) {
        ctx.beginPath();
        ctx.moveTo(px, -24);
        ctx.lineTo(px, 24);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Magical Treasure-Locked Sea Barrier around Bigger Islands!
    if (totalTreasures < (isl.requiredTreasures || 0)) {
      ctx.save();
      this.traceIslandPath(ctx, isl, 72, 5, time * 1.4);
      ctx.fillStyle = 'rgba(147, 51, 234, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
      ctx.lineWidth = 5;
      ctx.setLineDash([18, 12]);
      ctx.lineDashOffset = -time * 40;
      ctx.stroke();
      ctx.setLineDash([]);

      // Prominent floating lock plaque at the island's dock approach!
      const lx = isl.dock ? isl.dock.seaX : isl.cx - isl.baseRadius - 60;
      const ly = isl.dock ? isl.dock.seaY - 20 : isl.cy;
      const label = `🔒 ${isl.sizeLabel} — Need ${isl.requiredTreasures} Relics (${totalTreasures}/${isl.requiredTreasures})`;
      ctx.font = 'bold 14px system-ui, sans-serif';
      const tw = ctx.measureText(label).width + 26;
      ctx.fillStyle = 'rgba(59, 7, 100, 0.92)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(lx - tw / 2, ly - 17, tw, 34, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx, ly);
      ctx.restore();
    }

    ctx.restore();
  }

  drawIslandRuins(ctx, isl) {
    ctx.save();
    ctx.translate(isl.cx, isl.cy);
    ctx.fillStyle = isl.biome.id === 'glacier' ? '#bae6fd' : '#e7e5e4';
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-30, -42, 12, 46);
    ctx.strokeRect(-30, -42, 12, 46);
    ctx.fillRect(18, -42, 12, 46);
    ctx.strokeRect(18, -42, 12, 46);
    ctx.fillRect(-36, -52, 72, 12);
    ctx.strokeRect(-36, -52, 72, 12);
    ctx.restore();
  }

  drawIslandTreasure(ctx, tr, isl, time) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    const pulse = 0.75 + Math.sin(time * 5) * 0.25;

    if (tr.method === 'dig') {
      ctx.fillStyle = isl.biome.id === 'glacier' ? '#c5dce8' : '#c49a5a';
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(204, 31, 31, ${0.72 + pulse * 0.28})`;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -4); ctx.lineTo(10, 10);
      ctx.moveTo(10, -4); ctx.lineTo(-10, 10);
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(Math.cos(time * 3.5) * 15, -10 + Math.sin(time * 4.5) * 5, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const glow = ctx.createRadialGradient(0, -6, 6, 0, -6, 38 * pulse);
      glow.addColorStop(0, 'rgba(255, 224, 102, 0.85)');
      glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -6, 38 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7c2d12';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-20, -16, 40, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-5, -6, 10, 10);
    }
    ctx.restore();
  }

  drawShipWake(ctx, wake) {
    if (!wake || wake.length === 0) return;
    ctx.save();
    for (const w of wake) {
      const alpha = Math.max(0, (w.life / w.maxLife) * 0.65);
      ctx.strokeStyle = `rgba(235, 252, 255, ${alpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, 10 + (1 - w.life / w.maxLife) * 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawDawnTreaderShip(ctx, state, time) {
    const s = state.ship;
    const bob = Math.sin(time * 2.6) * 4;
    const facingLeft = Math.cos(s.angle) < -0.15;
    const tilt = Math.sin(time * 2.1) * 0.04 + (s.moving ? 0.04 : 0);

    ctx.save();
    ctx.translate(s.x, s.y + bob);

    // Soft water ripple ring beneath hull
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.52)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 14, 72 + Math.sin(time * 3) * 4, 24, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle golden welcome halo when player is on foot near the ship
    if (!state.inBoat && Math.hypot(state.player.x - s.x, state.player.y - s.y) < 170) {
      const glow = ctx.createRadialGradient(0, -10, 18, 0, -10, 88);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.4)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -10, 88, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(tilt);
    if (facingLeft) ctx.scale(-1, 1);

    // Hull shadow
    ctx.fillStyle = 'rgba(10, 38, 56, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 62, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated Greek Trireme Rowing Oars along the hull of The Argo!
    const oarSwing = s.moving ? Math.sin(time * 11) * 10 : Math.sin(time * 2) * 2;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (const ox of [-30, -14, 2, 18, 34]) {
      ctx.beginPath();
      ctx.moveTo(ox, 2);
      ctx.lineTo(ox - 10 + oarSwing, 22);
      ctx.stroke();
    }

    // Wooden Greek Trireme Hull of The Argo
    ctx.fillStyle = '#9a5b25';
    ctx.strokeStyle = '#4e290b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-60, -4);
    ctx.quadraticCurveTo(0, 32, 64, -4);
    ctx.lineTo(50, -20);
    ctx.lineTo(-50, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bronze Greek Trireme Battering Ram at the Bow!
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(54, -4);
    ctx.lineTo(74, 2);
    ctx.lineTo(56, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden hull trim stripe & Greek round bronze shields along side
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-50, -8);
    ctx.quadraticCurveTo(0, 14, 52, -8);
    ctx.stroke();
    for (const sx of [-32, -16, 0, 16, 32]) {
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, -11, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Greek Hero standing proudly on deck when sailing The Argo!
    if (state.inBoat) {
      ctx.fillStyle = '#c81e1e';
      ctx.fillRect(-26, -34, 14, 15);
      ctx.fillStyle = '#fde0c2';
      ctx.beginPath();
      ctx.arc(-19, -41, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5b341a';
      ctx.beginPath();
      ctx.arc(-19, -43, 8, Math.PI, 0);
      ctx.fill();
      // Golden Laurel Wreath
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-19, -43, 8.5, Math.PI * 1.15, -0.15);
      ctx.stroke();
    }

    // Golden Curved Greek Swan/Pegasus Prow
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(46, -15);
    ctx.quadraticCurveTo(74, -34, 62, -52);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(62, -52, 6, 0, Math.PI * 2);
    ctx.fill();

    // Mast & Billowing Royal Aegean-Blue Sail with Golden Trim
    const billow = s.moving ? 26 + Math.sin(time * 8) * 3 : 14 + Math.sin(time * 3) * 2;
    ctx.fillStyle = '#4e290b';
    ctx.fillRect(-4, -104, 8, 88);

    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-26, -92);
    ctx.quadraticCurveTo(billow, -60, -26, -26);
    ctx.lineTo(28, -28);
    ctx.quadraticCurveTo(28 + billow * 0.75, -60, 28, -92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Athena's Golden Owl Crest on The Argo's sail
    ctx.fillStyle = '#fde047';
    ctx.font = '21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🦉', 8 + billow * 0.25, -59);

    // Top Pennant Flag
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -104);
    ctx.lineTo(22 + Math.sin(time * 7) * 4, -99);
    ctx.lineTo(0, -94);
    ctx.closePath();
    ctx.fill();

    // Athena's Aegis Shield around The Argo if cast at sea!
    if (state.inBoat && state.shieldTimer > 0) {
      ctx.strokeStyle = '#facc15';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.18)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -24, 78 + Math.sin(time * 9) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Red Pinch Warning Ring when being squeezed by the Clashing Rocks!
    if (state.inBoat && state.pinchWarning > 0) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.92)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -14, 76 + Math.sin(time * 24) * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawDecor(ctx, list, camX, camY, canvasW, canvasH, time) {
    for (const d of list) {
      if (d.x < camX - 40 || d.x > camX + canvasW + 40 || d.y < camY - 40 || d.y > camY + canvasH + 40) continue;
      if (d.kind === 'flower') {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4 * d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff9c4';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.6 * d.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'mushroom') {
        const glow = 0.45 + Math.sin(time * 2.5 + d.x) * 0.25;
        ctx.fillStyle = `rgba(120, 230, 255, ${glow * 0.35})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 10 * d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8f0dc';
        ctx.fillRect(d.x - 2, d.y - 1, 4, 6);
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.arc(d.x, d.y - 2, 5.5 * d.size, Math.PI, 0);
        ctx.fill();
      } else if (d.kind === 'shell') {
        ctx.fillStyle = '#fff1d6';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4 * d.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 8 * d.size, 4 * d.size, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawTree(ctx, t, time) {
    const sway = Math.sin(time * 1.4 + t.x * 0.02) * 2.2;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(t.scale, t.scale);

    ctx.fillStyle = 'rgba(25, 45, 30, 0.22)';
    ctx.beginPath();
    ctx.ellipse(4, 6, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (t.kind === 'ice_crystal') {
      ctx.fillStyle = '#9bd5f5';
      ctx.strokeStyle = '#e8f7ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.lineTo(18, -14);
      ctx.lineTo(12, 4);
      ctx.lineTo(-12, 4);
      ctx.lineTo(-18, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(7, -14);
      ctx.lineTo(0, 2);
      ctx.lineTo(-5, -14);
      ctx.closePath();
      ctx.fill();
    } else if (t.kind === 'palm') {
      ctx.strokeStyle = '#8b5e34';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(6, -24, 10 + sway, -48);
      ctx.stroke();
      ctx.translate(10 + sway, -48);
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3 + sway * 0.03);
        ctx.fillStyle = i % 2 === 0 ? '#4e9a46' : '#65b357';
        ctx.beginPath();
        ctx.ellipse(15, 0, 18, 6, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (t.kind === 'snow_pine' || t.kind === 'pine') {
      ctx.fillStyle = '#6c4427';
      ctx.fillRect(-5, -12, 10, 18);
      const dark = t.kind === 'snow_pine' ? '#2c5c4b' : '#28643a';
      const mid = t.kind === 'snow_pine' ? '#3a7560' : '#357d47';
      for (let layer = 0; layer < 3; layer++) {
        const ly = -12 - layer * 16;
        const lw = 28 - layer * 6;
        ctx.fillStyle = layer % 2 === 0 ? dark : mid;
        ctx.beginPath();
        ctx.moveTo(sway * (layer * 0.35), ly - 24);
        ctx.lineTo(lw, ly + 4);
        ctx.lineTo(-lw, ly + 4);
        ctx.closePath();
        ctx.fill();

        if (t.kind === 'snow_pine') {
          ctx.fillStyle = '#f2f9ff';
          ctx.beginPath();
          ctx.moveTo(sway * (layer * 0.35), ly - 24);
          ctx.lineTo(lw * 0.55, ly - 8);
          ctx.lineTo(0, ly - 12);
          ctx.lineTo(-lw * 0.55, ly - 8);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      ctx.fillStyle = '#6e4526';
      ctx.fillRect(-6, -18, 12, 24);
      const c1 = t.kind === 'golden_tree' ? '#d99126' : '#3c8541';
      const c2 = t.kind === 'golden_tree' ? '#f5b841' : '#56a652';
      const c3 = t.kind === 'golden_tree' ? '#ffe082' : '#7ac26b';
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(-12 + sway * 0.5, -28, 19, 0, Math.PI * 2);
      ctx.arc(13 + sway * 0.5, -27, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(sway * 0.7, -38, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c3;
      ctx.beginPath();
      ctx.arc(-5 + sway * 0.7, -44, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawRock(ctx, rk) {
    ctx.save();
    ctx.translate(rk.x, rk.y);
    ctx.fillStyle = 'rgba(20, 30, 30, 0.2)';
    ctx.beginPath();
    ctx.ellipse(3, 5, rk.r * 1.05, rk.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rk.snowy ? '#8b9ba8' : '#7f8782';
    ctx.beginPath();
    ctx.ellipse(0, 0, rk.r, rk.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    if (rk.snowy) {
      ctx.fillStyle = '#f2f9ff';
      ctx.beginPath();
      ctx.ellipse(-2, -rk.r * 0.28, rk.r * 0.72, rk.r * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (rk.mossy) {
      ctx.fillStyle = '#5da14e';
      ctx.beginPath();
      ctx.ellipse(-3, -rk.r * 0.25, rk.r * 0.58, rk.r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawLandmark(ctx, lm, state, time) {
    ctx.save();
    ctx.translate(lm.x, lm.y);

    if (lm.id === 'wardrobe') {
      // Marble Temple Gate of Hermes
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 42, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      const glow = ctx.createRadialGradient(0, 4, 4, 0, 16, 62);
      glow.addColorStop(0, 'rgba(255, 228, 130, 0.78)');
      glow.addColorStop(1, 'rgba(255, 228, 130, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 12, 62, 0, Math.PI * 2);
      ctx.fill();
      // Glowing Olympian portal interior
      ctx.fillStyle = '#ffe58f';
      ctx.fillRect(-16, -54, 32, 62);
      // Marble steps & twin fluted columns
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-38, 4, 76, 8);
      ctx.strokeRect(-38, 4, 76, 8);
      ctx.fillRect(-32, -56, 14, 60);
      ctx.strokeRect(-32, -56, 14, 60);
      ctx.fillRect(18, -56, 14, 60);
      ctx.strokeRect(18, -56, 14, 60);
      // Triangular Greek Pediment
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(-40, -56);
      ctx.lineTo(0, -82);
      ctx.lineTo(40, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, -65, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === 'lamppost') {
      // Eternal Olympic Flame Pedestal & Bronze Cauldron
      const flick = 0.88 + Math.sin(time * 9) * 0.12;
      const halo = ctx.createRadialGradient(0, -34, 10, 0, -34, 120 * flick);
      halo.addColorStop(0, 'rgba(255, 206, 84, 0.56)');
      halo.addColorStop(1, 'rgba(255, 206, 84, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -34, 120 * flick, 0, Math.PI * 2);
      ctx.fill();
      // Marble fluted pillar
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-16, 0, 32, 8);
      ctx.strokeRect(-16, 0, 32, 8);
      ctx.fillRect(-10, -54, 20, 54);
      ctx.strokeRect(-10, -54, 20, 54);
      // Bronze Olympic Fire Bowl
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(-20, -68);
      ctx.lineTo(20, -68);
      ctx.lineTo(13, -54);
      ctx.lineTo(-13, -54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Animated blazing Olympic Flame!
      const fh = 28 + Math.sin(time * 13) * 6;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-14, -68);
      ctx.quadraticCurveTo(0, -68 - fh, 14, -68);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-7, -68);
      ctx.quadraticCurveTo(0, -68 - fh * 0.72, 7, -68);
      ctx.fill();
    } else if (lm.id === 'tumnus_cave') {
      ctx.fillStyle = '#b46f4e';
      ctx.beginPath();
      ctx.arc(0, 4, 48, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f2f9ff';
      ctx.beginPath();
      ctx.arc(0, -2, 46, Math.PI * 1.08, -0.08);
      ctx.fill();
      ctx.fillStyle = '#7c4321';
      ctx.strokeStyle = '#3d1e0d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 4, 18, Math.PI, 0);
      ctx.lineTo(18, 6);
      ctx.lineTo(-18, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(24, -12, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (lm.id === 'beaver_lodge') {
      const puff = (time * 18) % 35;
      ctx.fillStyle = `rgba(255,255,255,${0.6 - puff / 60})`;
      ctx.beginPath();
      ctx.arc(16 + Math.sin(time * 2) * 5, -52 - puff, 8 + puff * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7b4c28';
      ctx.strokeStyle = '#4a2c14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 8, 44, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6c757d';
      ctx.fillRect(10, -48, 12, 22);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-20, -14, 14, 12);
      ctx.fillStyle = '#4a2c14';
      ctx.beginPath();
      ctx.arc(10, 8, 12, Math.PI, 0);
      ctx.fill();
    } else if (lm.id === 'stone_table') {
      const drawTent = (tx, ty, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(tx - 26, ty);
        ctx.lineTo(tx, ty - 42);
        ctx.lineTo(tx + 26, ty);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 42);
        ctx.lineTo(tx + 14 + Math.sin(time * 4) * 3, ty - 48);
        ctx.lineTo(tx, ty - 52);
        ctx.closePath();
        ctx.fill();
      };
      drawTent(-108, -26, '#c82333');
      drawTent(108, -26, '#1d4ed8');
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 62, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d6d3cb';
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-54, -22, 108, 36, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -4, 10, 0, Math.PI * 2);
      ctx.stroke();
    } else if (lm.id === 'dryad_glade') {
      ctx.strokeStyle = 'rgba(255, 220, 110, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (lm.id === 'beruna_ruins') {
      ctx.fillStyle = '#e7e5e4';
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-44, -56, 16, 62);
      ctx.strokeRect(-44, -56, 16, 62);
      ctx.fillRect(28, -56, 16, 62);
      ctx.strokeRect(28, -56, 16, 62);
      ctx.fillRect(-52, -68, 104, 14);
      ctx.strokeRect(-52, -68, 104, 14);
      ctx.fillStyle = '#4d9a48';
      ctx.beginPath();
      ctx.arc(-36, -54, 8, 0, Math.PI * 2);
      ctx.arc(34, -40, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === 'frozen_spire') {
      const drawTower = (tx, ty, h, w) => {
        ctx.fillStyle = '#b8e3fa';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.fillRect(tx - w / 2, ty - h, w, h);
        ctx.strokeRect(tx - w / 2, ty - h, w, h);
        ctx.fillStyle = '#7cc6f0';
        ctx.beginPath();
        ctx.moveTo(tx - w / 2 - 4, ty - h);
        ctx.lineTo(tx, ty - h - 38);
        ctx.lineTo(tx + w / 2 + 4, ty - h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawTower(-55, -25, 65, 26);
      drawTower(55, -25, 65, 26);
      drawTower(0, -45, 92, 36);
    } else if (lm.id === 'cair_paravel') {
      // Grand Acropolis Parthenon of Iolcus!
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 96, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiered Marble Stylobate Steps
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-86, 0, 172, 12);
      ctx.strokeRect(-86, 0, 172, 12);
      ctx.fillRect(-78, -10, 156, 10);
      ctx.strokeRect(-78, -10, 156, 10);
      // Inner sanctuary shaded wall
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-68, -80, 136, 70);
      // 6 Fluted Marble Columns
      for (const cx of [-66, -40, -14, 14, 40, 66]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.fillRect(cx - 7, -82, 14, 72);
        ctx.strokeRect(cx - 7, -82, 14, 72);
      }
      // Golden Frieze Entablature
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.fillRect(-78, -94, 156, 12);
      ctx.strokeRect(-78, -94, 156, 12);
      // Grand Marble Pediment Roof
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-88, -94);
      ctx.lineTo(0, -138);
      ctx.lineTo(88, -94);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Aegean Blue & Gold Olympian Crest inside Pediment
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(0, -110, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -110, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Fluttering Aegean Banner on Apex
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.moveTo(0, -138);
      ctx.lineTo(22 + Math.sin(time * 5) * 4, -146);
      ctx.lineTo(0, -154);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  drawTreasureSpot(ctx, tr, state, time) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    const pulse = 0.75 + Math.sin(time * 5) * 0.25;

    if (tr.method === 'dig') {
      ctx.fillStyle = tr.region === 'cair_paravel' ? '#d4a962' : tr.region === 'lantern_waste' ? '#c5dce8' : '#9c7849';
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(204, 31, 31, ${0.7 + pulse * 0.3})`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -4); ctx.lineTo(10, 10);
      ctx.moveTo(10, -4); ctx.lineTo(-10, 10);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(Math.cos(time * 3) * 16, -10 + Math.sin(time * 4) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (tr.method === 'thaw') {
      ctx.fillStyle = '#854d0e';
      ctx.fillRect(-16, -12, 32, 22);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-16, -4, 32, 5);
      ctx.fillStyle = 'rgba(147, 217, 255, 0.72)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-24, 14);
      ctx.lineTo(-20, -24);
      ctx.lineTo(0, -34);
      ctx.lineTo(22, -22);
      ctx.lineTo(24, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (tr.method === 'chimes' || tr.method === 'braziers') {
      const unlocked =
        (tr.method === 'chimes' && state.chimeProgress >= 3) ||
        (tr.method === 'braziers' && state.litBraziers.length >= 3);
      if (unlocked) {
        const glow = ctx.createRadialGradient(0, -6, 6, 0, -6, 42 * pulse);
        glow.addColorStop(0, 'rgba(255, 224, 102, 0.85)');
        glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -6, 42 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7c2d12';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-20, -16, 40, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-5, -6, 10, 10);
      if (!unlocked) {
        ctx.fillStyle = tr.method === 'braziers' ? 'rgba(125, 211, 252, 0.42)' : 'rgba(196, 181, 253, 0.38)';
        ctx.strokeStyle = tr.method === 'braziers' ? '#e0f2fe' : '#ddd6fe';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, -4, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawChime(ctx, ch, state, time) {
    const rung = state.chimeProgress >= ch.order;
    const sway = Math.sin(time * (rung ? 6 : 2) + ch.order) * (rung ? 5 : 2);
    ctx.save();
    ctx.translate(ch.x, ch.y);
    ctx.strokeStyle = '#6c4427';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, 8);
    ctx.lineTo(-18, -36);
    ctx.lineTo(18, -36);
    ctx.lineTo(18, 8);
    ctx.stroke();
    ctx.translate(0, -34);
    ctx.rotate(sway * 0.03);
    ctx.fillStyle = rung ? '#22c55e' : ch.color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 16, 12, Math.PI, 0);
    ctx.lineTo(14, 28);
    ctx.lineTo(-14, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.label, 0, 20);
    ctx.restore();
  }

  drawBrazier(ctx, br, state, time) {
    const lit = state.litBraziers.includes(br.id);
    ctx.save();
    ctx.translate(br.x, br.y);
    if (lit) {
      const flick = 0.9 + Math.sin(time * 12 + br.x) * 0.12;
      const glow = ctx.createRadialGradient(0, -18, 5, 0, -18, 65 * flick);
      glow.addColorStop(0, 'rgba(255, 166, 43, 0.7)');
      glow.addColorStop(1, 'rgba(255, 166, 43, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -18, 65 * flick, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-18, -12);
    ctx.lineTo(18, -12);
    ctx.lineTo(11, 6);
    ctx.lineTo(-11, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (lit) {
      const h = 24 + Math.sin(time * 14 + br.x) * 5;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.quadraticCurveTo(0, -12 - h, 12, -12);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.quadraticCurveTo(0, -12 - h * 0.7, 6, -12);
      ctx.fill();
    } else {
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.ellipse(0, -12, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawAcorn(ctx, ac, time) {
    // Gleaming Golden Drachma Coin!
    const bob = Math.sin(time * 4 + ac.x * 0.05) * 4;
    const spinW = 6 + Math.abs(Math.cos(time * 3 + ac.y * 0.03)) * 4;
    ctx.save();
    ctx.translate(ac.x, ac.y + bob);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.36)';
    ctx.beginPath();
    ctx.arc(0, -4, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -4, spinW, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -4, Math.max(2, spinW * 0.58), 6.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-spinW * 0.3, -7, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawNPC(ctx, npc, state, time) {
    const bob = Math.sin(time * 3 + npc.x) * 2;
    ctx.save();
    ctx.translate(npc.x, npc.y);

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);

    if (npc.sprite === 'lion') {
      ctx.fillStyle = '#d98a2b';
      ctx.beginPath();
      ctx.ellipse(0, -8, 22, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(0, -26, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5b841';
      ctx.beginPath();
      ctx.arc(0, -25, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#291708';
      ctx.beginPath();
      ctx.arc(-4.5, -27, 2, 0, Math.PI * 2);
      ctx.arc(4.5, -27, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-3, -22); ctx.lineTo(3, -22); ctx.lineTo(0, -19);
      ctx.fill();
    } else if (npc.sprite === 'faun') {
      ctx.fillStyle = '#7c4a26';
      ctx.fillRect(-7, -8, 5, 14);
      ctx.fillRect(2, -8, 5, 14);
      ctx.fillStyle = '#c88c5c';
      ctx.beginPath();
      ctx.roundRect(-10, -26, 20, 20, 7);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-11, -24, 22, 6);
      ctx.fillRect(4, -22, 5, 13);
      ctx.fillStyle = '#f3cfb3';
      ctx.beginPath();
      ctx.arc(0, -33, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c3419';
      ctx.fillRect(-7, -45, 3, 6);
      ctx.fillRect(4, -45, 3, 6);
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(-3.5, -34, 1.6, 0, Math.PI * 2);
      ctx.arc(3.5, -34, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (npc.sprite === 'beaver') {
      ctx.fillStyle = '#47301e';
      ctx.beginPath();
      ctx.ellipse(-14, 0, 12, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c4d2b';
      ctx.beginPath();
      ctx.ellipse(0, -12, 15, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9a653c';
      ctx.beginPath();
      ctx.arc(0, -26, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-3, -21, 6, 4);
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-4, -28, 1.8, 0, Math.PI * 2);
      ctx.arc(4, -28, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (npc.sprite === 'badger') {
      ctx.fillStyle = '#374151';
      ctx.beginPath();
      ctx.ellipse(0, -10, 15, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f9fafb';
      ctx.beginPath();
      ctx.arc(0, -24, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(-7, -33, 4, 14);
      ctx.fillRect(3, -33, 4, 14);
    } else if (npc.sprite === 'centaur') {
      ctx.fillStyle = '#8b4513';
      ctx.beginPath();
      ctx.ellipse(0, -8, 19, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-8, -32, 16, 20);
      ctx.fillStyle = '#e7bfa0';
      ctx.beginPath();
      ctx.arc(0, -40, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(0, -43, 9.5, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.ellipse(0, -8, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -19, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(-6, -26, 4, 0, Math.PI * 2);
      ctx.arc(6, -26, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.quadraticCurveTo(8, -38, 14, -34);
      ctx.stroke();
    }

    if (!state.talkedNpcs.includes(npc.id)) {
      const qBob = Math.sin(time * 5.5) * 4;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -56 + qBob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#713f12';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -55.5 + qBob);
    }

    ctx.font = 'bold 12px Georgia, serif';
    const nw = ctx.measureText(npc.name).width;
    ctx.fillStyle = 'rgba(28, 22, 16, 0.68)';
    ctx.beginPath();
    ctx.roundRect(-nw / 2 - 6, 13, nw + 12, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(npc.name, 0, 22);

    ctx.restore();
  }

  drawPlayer(ctx, state, time) {
    const p = state.player;
    const walkCycle = p.moving ? Math.sin(time * 14) : 0;
    const bob = p.moving ? Math.abs(walkCycle) * 3.5 : Math.sin(time * 2.5) * 1;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (state.tools.includes('lantern')) {
      const lg = ctx.createRadialGradient(0, -14, 8, 0, -14, 72);
      lg.addColorStop(0, 'rgba(255, 224, 120, 0.34)');
      lg.addColorStop(1, 'rgba(255, 224, 120, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, -14, 72, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 14, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob);

    ctx.fillStyle = '#4a2c14';
    ctx.beginPath();
    ctx.arc(-5, 5 + walkCycle * 3.5, 4.2, 0, Math.PI * 2);
    ctx.arc(5, 5 - walkCycle * 3.5, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c81e1e';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-9, -24);
    ctx.lineTo(9, -24);
    ctx.lineTo(12, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.fillRect(-3, -22, 6, 18);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.roundRect(-10, -25, 20, 6, 3);
    ctx.fill();

    ctx.fillStyle = '#fde0c2';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -33, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5b341a';
    ctx.beginPath();
    ctx.arc(0, -35.5, 10.5, Math.PI * 1.05, -0.05);
    ctx.fill();
    // Golden Greek Laurel Wreath Crown!
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -36, 11, Math.PI * 1.12, -0.12);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -44, 3.2, 0, Math.PI * 2);
    ctx.fill();

    const lookX = Math.cos(p.facingAngle) * 2.5;
    const lookY = Math.sin(p.facingAngle) * 1.5;
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(-3.5 + lookX, -32.5 + lookY, 1.8, 0, Math.PI * 2);
    ctx.arc(3.5 + lookX, -32.5 + lookY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Narnian Sword carried at explorer's side!
    const bladeLvl = state.skills.dragon_blade || 0;
    ctx.save();
    ctx.translate(12, -14);
    ctx.rotate(-0.45);
    ctx.fillStyle = bladeLvl > 0 ? '#fde047' : '#e2e8f0';
    ctx.strokeStyle = bladeLvl > 0 ? '#b45309' : '#475569';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-2, -16, 4, 16);
    ctx.strokeRect(-2, -16, 4, 16);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-5, -2, 10, 3);
    ctx.restore();

    // Aslan's Golden Shield bubble when active!
    if (state.shieldTimer > 0) {
      const pulse = 36 + Math.sin(time * 10) * 3;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -16, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Invulnerability brief shimmer after taking damage
    if (state.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -16, 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawLairKey(ctx, keyObj, time) {
    const bob = Math.sin(time * 4.5 + keyObj.x * 0.03) * 5;
    ctx.save();
    ctx.translate(keyObj.x, keyObj.y + bob);

    const glow = ctx.createRadialGradient(0, -4, 4, 0, -4, 28);
    glow.addColorStop(0, `${keyObj.color}88`);
    glow.addColorStop(1, `${keyObj.color}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -4, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-0.45);
    ctx.fillStyle = keyObj.color;
    ctx.strokeStyle = '#3b2108';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-10, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9db';
    ctx.beginPath();
    ctx.arc(-10, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = keyObj.color;
    ctx.fillRect(-3, -2.5, 20, 5);
    ctx.strokeRect(-3, -2.5, 20, 5);
    ctx.fillRect(8, 2.5, 3.5, 6);
    ctx.fillRect(13.5, 2.5, 3.5, 5);
    ctx.restore();
  }

  drawDragonLair(ctx, lair, state, time) {
    const unlocked = state.unlockedLairs.includes(lair.id);
    const defeated = state.defeatedDragons.includes(lair.dragon.id);

    ctx.save();
    ctx.translate(lair.x, lair.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 56, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = lair.dragon.element === 'frost' ? '#47657d' : '#4a433d';
    ctx.strokeStyle = '#26211d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 6, 52, Math.PI, 0);
    ctx.lineTo(52, 10);
    ctx.lineTo(-52, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d2723';
    ctx.beginPath();
    ctx.arc(0, 8, 28, Math.PI, 0);
    ctx.lineTo(28, 10);
    ctx.lineTo(-28, 10);
    ctx.closePath();
    ctx.fill();

    if (!unlocked) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      for (let bx = -18; bx <= 18; bx += 9) {
        ctx.beginPath();
        ctx.moveTo(bx, -16);
        ctx.lineTo(bx, 10);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-26, -4);
      ctx.lineTo(26, -4);
      ctx.stroke();

      const pulse = 1 + Math.sin(time * 5) * 0.08;
      ctx.save();
      ctx.translate(0, -10);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-11, -6, 22, 17, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -7, 7, Math.PI, 0);
      ctx.stroke();
      ctx.restore();

      const label = `🔒 ${lair.keysRequired} Key${lair.keysRequired > 1 ? 's' : ''}`;
      ctx.font = 'bold 12px system-ui, sans-serif';
      const w = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(30, 18, 10, 0.86)';
      ctx.beginPath();
      ctx.roundRect(-w / 2, -62, w, 20, 8);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -52);
    } else if (!defeated) {
      const c = lair.dragon.element === 'frost' ? 'rgba(56, 189, 248, 0.65)' : 'rgba(249, 115, 22, 0.65)';
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(0, 6, 24, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 6, 24, Math.PI, 0);
      ctx.fill();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText('✓ Cleared', 0, -50);
    }
    ctx.restore();
  }

  drawDragon(ctx, dr, time) {
    const palettes = {
      fire: { body: '#dc2626', wing: '#991b1b', belly: '#fbbf24', glow: '#f97316' },
      frost: { body: '#0284c7', wing: '#0369a1', belly: '#bae6fd', glow: '#38bdf8' },
      emerald: { body: '#16a34a', wing: '#166534', belly: '#bef264', glow: '#4ade80' },
      storm: { body: '#7e22ce', wing: '#581c87', belly: '#fde047', glow: '#c084fc' }
    };
    const pal = palettes[dr.element] || palettes.fire;
    const flap = Math.sin(time * 9 + dr.homeX) * 18;
    const hover = Math.sin(time * 4.5 + dr.homeY) * 6;
    const facingLeft = Math.cos(dr.angle) < 0;
    const scale = dr.maxHp >= 14 ? 1.32 : dr.maxHp >= 9 ? 1.12 : 0.96;

    ctx.save();
    ctx.translate(dr.x, dr.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 20, 34 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (dr.fireCooldown < 0.45) {
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -18 + hover, (40 + (0.45 - dr.fireCooldown) * 40) * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(0, -22 + hover);
    ctx.scale(facingLeft ? -scale : scale, scale);

    const flash = dr.hitFlash > 0;
    const bodyCol = flash ? '#ffffff' : pal.body;
    const wingCol = flash ? '#fef08a' : pal.wing;

    ctx.fillStyle = wingCol;
    ctx.strokeStyle = '#1f1612';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(-34, -36 - flap * 0.7);
    ctx.lineTo(-10, -22 - flap * 0.4);
    ctx.lineTo(10, -34 - flap * 0.6);
    ctx.lineTo(14, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = bodyCol;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.quadraticCurveTo(-42, 10 + Math.sin(time * 7) * 8, -50, -4);
    ctx.stroke();

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = '#1f1612';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 15, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flash ? '#ffffff' : pal.belly;
    ctx.beginPath();
    ctx.ellipse(4, 7, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = wingCol;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-28, -32 + flap);
    ctx.lineTo(-6, -16 + flap * 0.6);
    ctx.lineTo(12, -26 + flap * 0.85);
    ctx.lineTo(10, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(22, -10, 14, 11, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(26, -15, 16, 10, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(16, -18); ctx.lineTo(8, -30); ctx.lineTo(22, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(26, -13, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(27, -13, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    const barW = 72;
    const barY = -66 * scale + hover;
    ctx.font = 'bold 12px Georgia, serif';
    const nw = ctx.measureText(dr.name).width;
    ctx.fillStyle = 'rgba(20, 12, 10, 0.78)';
    ctx.beginPath();
    ctx.roundRect(-nw / 2 - 7, barY - 22, nw + 14, 17, 6);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dr.name, 0, barY - 13.5);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.beginPath();
    ctx.roundRect(-barW / 2 - 2, barY - 2, barW + 4, 11, 5);
    ctx.fill();
    const pct = Math.max(0, dr.hp / dr.maxHp);
    ctx.fillStyle = pct > 0.45 ? '#ef4444' : '#f97316';
    ctx.beginPath();
    ctx.roundRect(-barW / 2, barY, barW * pct, 7, 3.5);
    ctx.fill();

    ctx.restore();
  }

  drawSlashEffects(ctx, state) {
    for (const sl of state.slashes) {
      const alpha = Math.max(0, sl.life / sl.maxLife);
      ctx.save();
      ctx.translate(sl.x, sl.y - 12);
      ctx.globalAlpha = alpha;
      if (sl.whirlwind) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(0, 0, sl.radius * (1.15 - alpha * 0.25), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, sl.radius * (0.95 - alpha * 0.2), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.rotate(sl.angle);
        ctx.strokeStyle = sl.fiery ? '#f97316' : '#fef08a';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, sl.radius, -1.05, 1.05);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, sl.radius - 3, -0.9, 0.9);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawProjectiles(ctx, projectiles, time) {
    for (const pr of projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius * 2.1);
      glow.addColorStop(0, pr.color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + Math.sin(time * 22) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFloatingTexts(ctx, texts) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of texts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(20, 10, 4, 0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  // ==================== LEGENDARY BIG ISLAND MAGIC RENDERERS ====================

  drawLegendaryMagicFloor(ctx, isl, state, time) {
    // 1. Goldwater Midas Pool!
    if (isl.goldPool) {
      const gp = isl.goldPool;
      ctx.save();
      const grad = ctx.createRadialGradient(gp.x, gp.y, 16, gp.x, gp.y, gp.radius);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#eab308');
      grad.addColorStop(1, '#a16207');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gp.x, gp.y, gp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Shimmering gold ripples
      ctx.strokeStyle = 'rgba(255, 251, 220, 0.6)';
      ctx.lineWidth = 2.5;
      for (let r = 28; r < gp.radius - 10; r += 34) {
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, r + Math.sin(time * 3 + r) * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Ramandu's Starlight Circle
    if (isl.magicType === 'celestial') {
      ctx.save();
      ctx.translate(isl.cx, isl.cy);
      ctx.rotate(time * 0.15);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 210, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 145, Math.sin(a) * 145);
        ctx.lineTo(Math.cos(a) * 210, Math.sin(a) * 210);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Arcane Teleport Mirror Portals
    if (isl.portals) {
      for (const p of isl.portals) {
        ctx.save();
        ctx.translate(p.x, p.y);
        const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 44);
        glow.addColorStop(0, p.color);
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(time * 3.2);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 10 + Math.sin(time * 6) * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 4. Arcane Magic Rune Circles (Magician's Island)
    if (isl.magicRunes) {
      for (const r of isl.magicRunes) {
        const active = (state.activatedRunes || []).includes(r.id);
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.fillStyle = active ? 'rgba(250, 204, 21, 0.35)' : 'rgba(56, 189, 248, 0.16)';
        ctx.strokeStyle = active ? '#facc15' : r.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = active ? '#fef08a' : '#e0f2fe';
        ctx.font = 'bold 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(active ? '★' : r.label, 0, 0);
        ctx.restore();
      }
    }

    // 5. Erupting Volcanic Fire Geysers (Dragon Island & Ramandu's Island)
    if (isl.geysers) {
      for (const g of isl.geysers) {
        const cycle = (time + g.offset) % g.period;
        const erupting = cycle >= g.period - 0.85;
        const warning = !erupting && cycle >= g.period - 1.95;

        ctx.save();
        ctx.translate(g.x, g.y);
        // Dark volcanic crater
        ctx.fillStyle = '#3f281c';
        ctx.strokeStyle = warning || erupting ? '#f97316' : '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (warning) {
          const pct = (cycle - (g.period - 1.95)) / 1.1;
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.fillStyle = `rgba(249, 115, 22, ${0.15 + pct * 0.25})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, g.radius * (0.45 + pct * 0.55), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (erupting) {
          const grad = ctx.createRadialGradient(0, -10, 6, 0, 0, g.radius);
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.85)');
          grad.addColorStop(1, 'rgba(220, 38, 38, 0.2)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  drawSunPillar(ctx, sp, state, time) {
    const litTimer = (state.sunPillarTimers && state.sunPillarTimers[sp.id]) || 0;
    const solved = state.sunPillarsSolved;
    const active = solved || litTimer > 0;
    ctx.save();
    ctx.translate(sp.x, sp.y);
    if (active) {
      const glow = ctx.createRadialGradient(0, -24, 6, 0, -24, 54);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.78)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -24, 54, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = active ? '#facc15' : '#94a3b8';
    ctx.strokeStyle = '#57360d';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-13, -44, 26, 48);
    ctx.strokeRect(-13, -44, 26, 48);
    ctx.fillStyle = active ? '#fef08a' : '#cbd5e1';
    ctx.beginPath();
    ctx.arc(0, -52, 13 + (active ? Math.sin(time * 8) * 2 : 0), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☀️', 0, -52);
    ctx.restore();
  }

  drawStarlightBeacon(ctx, bc, state, time) {
    const lit = (state.litDarkBeacons || []).includes(bc.id);
    ctx.save();
    ctx.translate(bc.x, bc.y);
    if (lit) {
      const glow = ctx.createRadialGradient(0, -30, 8, 0, -30, 95);
      glow.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
      glow.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -30, 95, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-10, -42, 20, 46);
    ctx.strokeRect(-10, -42, 20, 46);
    ctx.fillStyle = lit ? '#fef08a' : '#64748b';
    ctx.beginPath();
    ctx.arc(0, -48, 12 + (lit ? Math.sin(time * 7) * 2 : 0), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawSeaSerpent(ctx, srp, time) {
    const pal = {
      fire: { main: '#dc2626', belly: '#fb923c', fin: '#fde047' },
      frost: { main: '#0284c7', belly: '#7dd3fc', fin: '#e0f2fe' },
      emerald: { main: '#15803d', belly: '#4ade80', fin: '#bef264' },
      storm: { main: '#7e22ce', belly: '#c084fc', fin: '#fde047' }
    }[srp.element] || { main: '#15803d', belly: '#4ade80', fin: '#bef264' };

    const scale = srp.isAlpha ? 1.24 : 1.0;
    ctx.save();
    ctx.translate(srp.x, srp.y);

    // Churning white water splash wake beneath coils!
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.62)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 8, 42 * scale + Math.sin(time * 8 + srp.homeX) * 5, 16 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Telegraph glow before spitting!
    if (srp.fireCooldown < 0.42) {
      ctx.strokeStyle = pal.fin;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -6, 36 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.scale(scale, scale);

    // 6 dramatic undulating scaly body segments emerging from the ocean waves!
    for (let seg = 5; seg >= 0; seg--) {
      const wave = Math.sin(time * 7.5 + seg * 1.15 + srp.homeY) * 11;
      const sx = -Math.cos(srp.angle) * seg * 16 + Math.sin(srp.angle) * wave * 0.45;
      const sy = -Math.sin(srp.angle) * seg * 11 + wave * 0.75;
      const r = seg === 0 ? 20 : Math.max(8, 19 - seg * 2.1);

      ctx.fillStyle = srp.hitFlash > 0 ? '#ffffff' : pal.main;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lighter belly scale highlight
      ctx.fillStyle = srp.hitFlash > 0 ? '#fef08a' : pal.belly;
      ctx.beginPath();
      ctx.arc(sx, sy + r * 0.28, r * 0.52, 0, Math.PI * 2);
      ctx.fill();

      // Spiny dorsal crest fin on every segment
      ctx.fillStyle = pal.fin;
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy - r + 2);
      ctx.lineTo(sx, sy - r - (seg === 0 ? 15 : 11));
      ctx.lineTo(sx + 6, sy - r + 2);
      ctx.closePath();
      ctx.fill();
    }

    // Fierce horned serpent head & glowing eyes + fangs
    const hx = Math.cos(srp.angle) * 10;
    const hy = Math.sin(srp.angle) * 6;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(hx - 4, hy - 6, 3.6, 0, Math.PI * 2);
    ctx.arc(hx + 5, hy - 6, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(hx - 4, hy - 6, 1.5, 0, Math.PI * 2);
    ctx.arc(hx + 5, hy - 6, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Fangs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(hx - 4, hy + 4); ctx.lineTo(hx - 2, hy + 11); ctx.lineTo(hx, hy + 4);
    ctx.moveTo(hx + 3, hy + 4); ctx.lineTo(hx + 5, hy + 11); ctx.lineTo(hx + 7, hy + 4);
    ctx.fill();

    ctx.restore();

    // Name & HP bar
    const barW = 72;
    const barY = -58 * scale;
    ctx.font = 'bold 11.5px Georgia, serif';
    const nw = ctx.measureText(srp.name).width;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.beginPath();
    ctx.roundRect(-nw / 2 - 6, barY - 18, nw + 12, 16, 5);
    ctx.fill();
    ctx.fillStyle = srp.isAlpha ? '#fde047' : '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(srp.name, 0, barY - 10);

    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.beginPath();
    ctx.roundRect(-barW / 2 - 1, barY + 1, barW + 2, 9, 4);
    ctx.fill();
    ctx.fillStyle = srp.isAlpha ? '#f97316' : '#22c55e';
    ctx.beginPath();
    ctx.roundRect(-barW / 2, barY + 2, barW * Math.max(0, srp.hp / srp.maxHp), 7, 3);
    ctx.fill();
    ctx.restore();
  }

  drawMeteors(ctx, meteors, time) {
    for (const m of meteors) {
      const pct = 1 - m.life / m.maxLife;
      ctx.save();
      if (pct < 0.55) {
        // Falling blazing meteor streak + impact target ring
        const fallY = m.y - (0.55 - pct) * 520;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius * (0.4 + pct), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(m.x, fallY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(m.x, fallY, 10, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Expanding fiery shockwave!
        const ex = (pct - 0.55) / 0.45;
        ctx.globalAlpha = Math.max(0, 1 - ex);
        ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius * (0.6 + ex * 0.7), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawDarkIslandMist(ctx, canvasW, canvasH, state, time) {
    const px = state.inBoat ? state.ship.x : state.player.x;
    const py = state.inBoat ? state.ship.y : state.player.y;
    const distDark = Math.hypot(px - 6460, py - 780);
    const litCount = (state.litDarkBeacons || []).length;
    if (distDark > 580 || litCount >= 4) return;

    const darknessAlpha = Math.max(0, (1 - litCount * 0.22) * (1 - Math.max(0, (distDark - 460) / 120)) * 0.84);
    if (darknessAlpha <= 0.05) return;

    const screenPx = px - state.camera.x;
    const screenPy = py - state.camera.y - 14;
    const lightRadius = 155 + litCount * 45 + Math.sin(time * 4) * 6;

    ctx.save();
    const grad = ctx.createRadialGradient(screenPx, screenPy, lightRadius * 0.45, screenPx, screenPy, lightRadius * 1.45);
    grad.addColorStop(0, 'rgba(10, 12, 26, 0)');
    grad.addColorStop(1, `rgba(10, 12, 26, ${darknessAlpha})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();
  }

  drawWhirlwinds(ctx, state, time) {
    if (state.litBraziers.length >= 3 || state.collectedTreasures.includes('narnia_crown')) return;
    for (const w of state.whirlwinds) {
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(time * 6);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 3.5;
      for (let r = 8; r <= 24; r += 8) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawWaypointGuidance(ctx, state, time) {
    const px = state.inBoat ? state.ship.x : state.player.x;
    const py = state.inBoat ? state.ship.y : state.player.y;
    const wp = state.waypoint;
    const dist = Math.hypot(wp.x - px, wp.y - py);
    const angle = Math.atan2(wp.y - py, wp.x - px);

    if (dist > 75) {
      const orbit = state.inBoat ? 78 : 44;
      ctx.save();
      ctx.translate(px + Math.cos(angle) * orbit, py - 14 + Math.sin(angle) * orbit);
      ctx.rotate(angle);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-6, -7.5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(wp.x, wp.y);
    const r = 18 + Math.sin(time * 5) * 6;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawParticles(ctx, particles) {
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawInteractPrompt(ctx, item, time) {
    const bob = Math.sin(time * 6) * 3;
    const x = item.x;
    const y = item.y - (item.type === 'board_ship' || item.type === 'land_ship' ? 115 : 68) + bob;
    const text = `[SPACE] ${item.prompt}`;

    ctx.save();
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    const w = ctx.measureText(text).width + 24;
    ctx.fillStyle = 'rgba(38, 24, 12, 0.92)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 16, w, 32, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  drawWeather(ctx, canvasW, canvasH, state, time) {
    const px = state.inBoat ? state.ship.x : state.player.x;
    const py = state.inBoat ? state.ship.y : state.player.y;
    const region = getRegionAt(px, py);
    const isSnowy = region.biome === 'snow' || region.biome === 'ice' || region.biome === 'snow_meadow';
    const isForest = region.biome === 'forest';
    const isSea = region.biome === 'sea';

    ctx.save();
    for (const w of this.weather) {
      const wx = ((w.x + Math.sin(time * 0.4 + w.drift) * 0.04 + (isSnowy || isSea ? time * 0.02 : 0)) % 1 + 1) % 1 * canvasW;
      const wy = ((w.y + time * w.speed * (isSnowy ? 1 : isSea ? 0.15 : -0.35)) % 1 + 1) % 1 * canvasH;

      if (isSnowy) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.arc(wx, wy, w.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (isForest) {
        const glow = 0.35 + Math.sin(time * 3 + w.drift) * 0.35;
        ctx.fillStyle = `rgba(253, 230, 138, ${glow})`;
        ctx.beginPath();
        ctx.arc(wx, wy, w.r * 1.15, 0, Math.PI * 2);
        ctx.fill();
      } else if (isSea) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.beginPath();
        ctx.arc(wx, wy, w.r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 250, 210, 0.38)';
        ctx.beginPath();
        ctx.arc(wx, wy, w.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
