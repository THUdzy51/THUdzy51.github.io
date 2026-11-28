/**
 * THUdzy51.github.io — Interactive 3D Rotating Experience Globe
 * Zero external dependencies: renders Natural Earth 110m coastlines,
 * Fibonacci-sphere land dot-matrix, elevated great-circle flight arcs,
 * and interactive domestic/international footprint pins on HTML5 Canvas.
 */
(function () {
  "use strict";

  const DEG2RAD = Math.PI / 180;

  function toUnitVec(lonDeg, latDeg) {
    const lon = lonDeg * DEG2RAD;
    const lat = latDeg * DEG2RAD;
    const cosLat = Math.cos(lat);
    return [cosLat * Math.sin(lon), Math.sin(lat), cosLat * Math.cos(lon)];
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function shortestLonDelta(fromDeg, toDeg) {
    return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
  }

  function normalizeLon(lonDeg) {
    return ((((lonDeg % 360) + 540) % 360) - 180);
  }

  function buildArcPoints(fromLon, fromLat, toLon, toLat, steps) {
    const a = toUnitVec(fromLon, fromLat);
    const b = toUnitVec(toLon, toLat);
    const dot = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1);
    const omega = Math.acos(dot);
    const sinOmega = Math.sin(omega);
    const maxLift = clamp(0.045 + omega * 0.135, 0.06, 0.27);
    const pts = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let x, y, z;
      if (sinOmega < 1e-4) {
        x = a[0] + (b[0] - a[0]) * t;
        y = a[1] + (b[1] - a[1]) * t;
        z = a[2] + (b[2] - a[2]) * t;
      } else {
        const w1 = Math.sin((1 - t) * omega) / sinOmega;
        const w2 = Math.sin(t * omega) / sinOmega;
        x = a[0] * w1 + b[0] * w2;
        y = a[1] * w1 + b[1] * w2;
        z = a[2] * w1 + b[2] * w2;
      }
      const alt = 1 + maxLift * Math.sin(Math.PI * t);
      pts.push([x * alt, y * alt, z * alt]);
    }
    return pts;
  }

  function getThemePalette() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    if (isDark) {
      return {
        isDark: true,
        glowInner: "rgba(125, 180, 232, 0.14)",
        glowMid: "rgba(125, 180, 232, 0.04)",
        oceanHighlight: "#192231",
        oceanMid: "#111722",
        oceanEdge: "#0b0f17",
        rimStroke: "rgba(163, 184, 212, 0.22)",
        graticule: "rgba(148, 163, 184, 0.08)",
        equator: "rgba(148, 163, 184, 0.15)",
        dotRgb: "162, 194, 228",
        dotAlphaMin: 0.18,
        dotAlphaMax: 0.72,
        coastStroke: "rgba(154, 189, 224, 0.34)",
        domestic: "#7db4e8",
        domesticRgb: "125, 180, 232",
        international: "#e5a93c",
        internationalRgb: "229, 169, 60",
        labelBg: "rgba(17, 22, 30, 0.92)",
        labelBorder: "rgba(148, 163, 184, 0.24)",
        labelText: "#edf1f7",
        pinCore: "#0e1116"
      };
    }
    return {
      isDark: false,
      glowInner: "rgba(29, 78, 137, 0.07)",
      glowMid: "rgba(29, 78, 137, 0.02)",
      oceanHighlight: "#ffffff",
      oceanMid: "#f3f6fa",
      oceanEdge: "#e4ecf5",
      rimStroke: "rgba(29, 78, 137, 0.20)",
      graticule: "rgba(29, 78, 137, 0.065)",
      equator: "rgba(29, 78, 137, 0.13)",
      dotRgb: "45, 78, 122",
      dotAlphaMin: 0.18,
      dotAlphaMax: 0.60,
      coastStroke: "rgba(29, 78, 137, 0.28)",
      domestic: "#1d4e89",
      domesticRgb: "29, 78, 137",
      international: "#b45309",
      internationalRgb: "180, 83, 9",
      labelBg: "rgba(255, 255, 255, 0.95)",
      labelBorder: "rgba(205, 212, 222, 0.95)",
      labelText: "#14181f",
      pinCore: "#ffffff"
    };
  }

  window.initExperienceGlobe = function initExperienceGlobe(options) {
    const canvas = options.canvas;
    const tooltipEl = options.tooltipEl;
    const experiences = Array.isArray(options.experiences) ? options.experiences : [];
    const onSelect = typeof options.onSelect === "function" ? options.onSelect : function () {};
    let currentLang = options.lang || "zh";
    let regionLabels = options.regionLabels || { domestic: "国内", international: "国际" };

    function pickText(field) {
      if (field && typeof field === "object") {
        return field[currentLang] || field.zh || field.en || "";
      }
      return field || "";
    }

    if (!canvas || !canvas.getContext) return null;
    const ctx = canvas.getContext("2d");

    // Precompute 3D land dots
    const rawDots = Array.isArray(window.WORLD_DOTS) ? window.WORLD_DOTS : [];
    const landDots = new Float32Array((rawDots.length / 2) * 3);
    for (let i = 0, j = 0; i < rawDots.length; i += 2, j += 3) {
      const v = toUnitVec(rawDots[i], rawDots[i + 1]);
      landDots[j] = v[0];
      landDots[j + 1] = v[1];
      landDots[j + 2] = v[2];
    }

    // Precompute 3D coastline rings
    const rawRings = Array.isArray(window.WORLD_LAND) ? window.WORLD_LAND : [];
    const coastRings = rawRings.map(function (ring) {
      const arr = new Float32Array((ring.length / 2) * 3);
      for (let i = 0, j = 0; i < ring.length; i += 2, j += 3) {
        const v = toUnitVec(ring[i], ring[i + 1]);
        arr[j] = v[0];
        arr[j + 1] = v[1];
        arr[j + 2] = v[2];
      }
      return arr;
    });

    // Precompute graticule lines
    const graticules = [];
    for (let lon = -180; lon < 180; lon += 30) {
      const pts = [];
      for (let lat = -84; lat <= 84; lat += 6) {
        pts.push(toUnitVec(lon, lat));
      }
      graticules.push({ pts: pts, isEquator: false });
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts = [];
      for (let lon = -180; lon <= 180; lon += 6) {
        pts.push(toUnitVec(lon, lat));
      }
      graticules.push({ pts: pts, isEquator: lat === 0 });
    }

    // Precompute experience points and great-circle arcs from home base
    const homeExp =
      experiences.find(function (e) {
        return e.isHome;
      }) || experiences[0];

    const markers = experiences.map(function (exp, idx) {
      const vec = toUnitVec(exp.lng, exp.lat);
      const isHome = homeExp && exp.id === homeExp.id;
      const arc =
        homeExp && !isHome
          ? buildArcPoints(homeExp.lng, homeExp.lat, exp.lng, exp.lat, 44)
          : null;
      return {
        exp: exp,
        vec: vec,
        arc: arc,
        phaseOffset: (idx * 0.23) % 1
      };
    });

    // Camera & interaction state
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let camLon = homeExp ? homeExp.lng - 8 : 108;
    let camLat = homeExp ? clamp(homeExp.lat - 12, -50, 50) : 24;
    let velLon = 0;
    let velLat = 0;

    let autoRotate = !prefersReducedMotion;
    let resumeAutoAt = 0;
    let activeRegion = "all";
    let selectedId = homeExp ? homeExp.id : null;
    let hoveredId = null;

    let animState = null; // { startLon, dLon, startLat, dLat, startTime, duration }
    let isDragging = false;
    let dragPointerId = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let dragMoved = false;

    let cssWidth = 480;
    let cssHeight = 480;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let palette = getThemePalette();
    let projectedPins = [];
    let rafId = null;
    let lastFrameTime = performance.now();
    let isInViewport = true;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssWidth = rect.width;
      cssHeight = rect.height;
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    }

    function projectPoint(ux, uy, uz, cosLon, sinLon, cosLat, sinLat) {
      const x1 = ux * cosLon - uz * sinLon;
      const z1 = ux * sinLon + uz * cosLon;
      const y = uy * cosLat - z1 * sinLat;
      const z = uy * sinLat + z1 * cosLat;
      return [x1, y, z];
    }

    function isRegionVisible(exp) {
      return activeRegion === "all" || exp.region === activeRegion;
    }

    function startFocusTransition(targetLon, targetLat, durationMs) {
      animState = {
        startLon: camLon,
        dLon: shortestLonDelta(camLon, targetLon),
        startLat: camLat,
        dLat: clamp(targetLat, -58, 58) - camLat,
        startTime: performance.now(),
        duration: durationMs || 760
      };
      velLon = 0;
      velLat = 0;
    }

    function drawVisiblePolyline(points, isFlat, cx, cy, R, cosLon, sinLon, cosLat, sinLat, maxJumpSq) {
      const count = isFlat ? points.length / 3 : points.length;
      if (count < 2) return;

      let prevX = 0,
        prevY = 0,
        prevZ = 0;
      let prevUx = 0,
        prevUy = 0,
        prevUz = 0;
      let drawing = false;

      for (let i = 0; i < count; i++) {
        const ux = isFlat ? points[i * 3] : points[i][0];
        const uy = isFlat ? points[i * 3 + 1] : points[i][1];
        const uz = isFlat ? points[i * 3 + 2] : points[i][2];

        const x1 = ux * cosLon - uz * sinLon;
        const z1 = ux * sinLon + uz * cosLon;
        const y = uy * cosLat - z1 * sinLat;
        const z = uy * sinLat + z1 * cosLat;

        if (i > 0) {
          const dux = ux - prevUx;
          const duy = uy - prevUy;
          const duz = uz - prevUz;
          const distSq = dux * dux + duy * duy + duz * duz;

          if (distSq > maxJumpSq) {
            drawing = false;
          } else if (prevZ > 0 && z > 0) {
            if (!drawing) {
              ctx.moveTo(cx + prevX * R, cy - prevY * R);
              drawing = true;
            }
            ctx.lineTo(cx + x1 * R, cy - y * R);
          } else if (prevZ > 0 && z <= 0) {
            const t = prevZ / (prevZ - z);
            const ix = prevX + (x1 - prevX) * t;
            const iy = prevY + (y - prevY) * t;
            if (!drawing) {
              ctx.moveTo(cx + prevX * R, cy - prevY * R);
            }
            ctx.lineTo(cx + ix * R, cy - iy * R);
            drawing = false;
          } else if (prevZ <= 0 && z > 0) {
            const t = prevZ / (prevZ - z);
            const ix = prevX + (x1 - prevX) * t;
            const iy = prevY + (y - prevY) * t;
            ctx.moveTo(cx + ix * R, cy - iy * R);
            ctx.lineTo(cx + x1 * R, cy - y * R);
            drawing = true;
          } else {
            drawing = false;
          }
        }

        prevX = x1;
        prevY = y;
        prevZ = z;
        prevUx = ux;
        prevUy = uy;
        prevUz = uz;
      }
    }

    function drawRoundedPill(x, y, text, isHighlighted, dotColor) {
      ctx.font = '500 11.5px "Inter", -apple-system, "PingFang SC", sans-serif';
      const padX = 8;
      const dotSpace = 11;
      const textW = ctx.measureText(text).width;
      const pillW = textW + padX * 2 + dotSpace;
      const pillH = 22;
      const px = clamp(x - pillW / 2, 8, cssWidth - pillW - 8);
      const py = clamp(y - pillH - 12, 8, cssHeight - pillH - 8);
      const r = 11;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px + r, py);
      ctx.arcTo(px + pillW, py, px + pillW, py + pillH, r);
      ctx.arcTo(px + pillW, py + pillH, px, py + pillH, r);
      ctx.arcTo(px, py + pillH, px, py, r);
      ctx.arcTo(px, py, px + pillW, py, r);
      ctx.closePath();

      ctx.fillStyle = palette.labelBg;
      ctx.fill();
      ctx.lineWidth = isHighlighted ? 1.3 : 1;
      ctx.strokeStyle = isHighlighted ? dotColor : palette.labelBorder;
      ctx.stroke();

      // Colored indicator dot
      ctx.beginPath();
      ctx.arc(px + padX + 3, py + pillH / 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();

      ctx.fillStyle = palette.labelText;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, px + padX + dotSpace, py + pillH / 2 + 0.5);
      ctx.restore();
    }

    function render(now) {
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      // Update camera rotation
      if (animState) {
        const elapsed = now - animState.startTime;
        const progress = clamp(elapsed / animState.duration, 0, 1);
        const eased = easeOutCubic(progress);
        camLon = normalizeLon(animState.startLon + animState.dLon * eased);
        camLat = animState.startLat + animState.dLat * eased;
        if (progress >= 1) {
          animState = null;
        }
      } else if (!isDragging) {
        if (Math.abs(velLon) > 0.01 || Math.abs(velLat) > 0.01) {
          camLon = normalizeLon(camLon + velLon);
          camLat = clamp(camLat + velLat, -60, 60);
          const damping = Math.pow(0.92, dt * 60);
          velLon *= damping;
          velLat *= damping;
        } else if (autoRotate && !hoveredId && now >= resumeAutoAt) {
          camLon = normalizeLon(camLon + dt * 7.2);
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      const cx = cssWidth / 2;
      const cy = cssHeight / 2;
      const R = Math.min(cssWidth, cssHeight) * 0.415;

      const lonRad = camLon * DEG2RAD;
      const latRad = camLat * DEG2RAD;
      const cosLon = Math.cos(lonRad);
      const sinLon = Math.sin(lonRad);
      const cosLat = Math.cos(latRad);
      const sinLat = Math.sin(latRad);

      // 1. Ambient outer glow
      const glow = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.24);
      glow.addColorStop(0, palette.glowInner);
      glow.addColorStop(0.65, palette.glowMid);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.24, 0, Math.PI * 2);
      ctx.fill();

      // 2. Ocean sphere fill with directional 3D lighting
      const sphereGrad = ctx.createRadialGradient(
        cx - R * 0.34,
        cy - R * 0.34,
        R * 0.08,
        cx,
        cy,
        R
      );
      sphereGrad.addColorStop(0, palette.oceanHighlight);
      sphereGrad.addColorStop(0.62, palette.oceanMid);
      sphereGrad.addColorStop(1, palette.oceanEdge);

      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      // Clip interior elements cleanly to sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      // 3. Latitude/longitude graticules
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (let g = 0; g < graticules.length; g++) {
        if (!graticules[g].isEquator) {
          drawVisiblePolyline(
            graticules[g].pts,
            false,
            cx,
            cy,
            R,
            cosLon,
            sinLon,
            cosLat,
            sinLat,
            0.3
          );
        }
      }
      ctx.strokeStyle = palette.graticule;
      ctx.stroke();

      // Equator slightly emphasized
      ctx.beginPath();
      for (let g = 0; g < graticules.length; g++) {
        if (graticules[g].isEquator) {
          drawVisiblePolyline(
            graticules[g].pts,
            false,
            cx,
            cy,
            R,
            cosLon,
            sinLon,
            cosLat,
            sinLat,
            0.3
          );
        }
      }
      ctx.strokeStyle = palette.equator;
      ctx.stroke();

      // 4. Fibonacci land dot-matrix with 3D depth shading
      const dotBaseR = clamp(R * 0.0078, 1.05, 1.75);
      for (let i = 0; i < landDots.length; i += 3) {
        const ux = landDots[i];
        const uy = landDots[i + 1];
        const uz = landDots[i + 2];

        const x1 = ux * cosLon - uz * sinLon;
        const z1 = ux * sinLon + uz * cosLon;
        const z = uy * sinLat + z1 * cosLat;
        if (z <= 0.01) continue;

        const y = uy * cosLat - z1 * sinLat;
        const alpha =
          palette.dotAlphaMin + (palette.dotAlphaMax - palette.dotAlphaMin) * Math.pow(z, 0.72);
        const radius = dotBaseR * (0.68 + 0.42 * z);

        ctx.fillStyle = "rgba(" + palette.dotRgb + "," + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(cx + x1 * R, cy - y * R, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Crisp Natural Earth vector coastlines
      ctx.beginPath();
      for (let r = 0; r < coastRings.length; r++) {
        drawVisiblePolyline(
          coastRings[r],
          true,
          cx,
          cy,
          R,
          cosLon,
          sinLon,
          cosLat,
          sinLat,
          0.32
        );
      }
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = palette.coastStroke;
      ctx.stroke();

      ctx.restore(); // end sphere clip

      // 6. Sphere crisp rim highlight
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = palette.rimStroke;
      ctx.stroke();

      // 7. Elevated 3D great-circle flight arcs (true sphere occlusion)
      const pulseClock = (now * 0.00028) % 1;
      for (let m = 0; m < markers.length; m++) {
        const item = markers[m];
        if (!item.arc) continue;
        const exp = item.exp;
        const activeMatch = isRegionVisible(exp);
        const isSelected = exp.id === selectedId || exp.id === hoveredId;
        const rgb = exp.region === "international" ? palette.internationalRgb : palette.domesticRgb;

        const pts = item.arc;
        const projArc = [];
        for (let i = 0; i < pts.length; i++) {
          const p = projectPoint(pts[i][0], pts[i][1], pts[i][2], cosLon, sinLon, cosLat, sinLat);
          // Visible if in front of horizon OR lifted above the unit sphere silhouette
          const vis = p[2] >= 0 || p[0] * p[0] + p[1] * p[1] >= 1.0;
          projArc.push({ x: cx + p[0] * R, y: cy - p[1] * R, z: p[2], vis: vis });
        }

        ctx.save();
        ctx.beginPath();
        let penDown = false;
        for (let i = 0; i < projArc.length; i++) {
          if (projArc[i].vis) {
            if (!penDown) {
              ctx.moveTo(projArc[i].x, projArc[i].y);
              penDown = true;
            } else {
              ctx.lineTo(projArc[i].x, projArc[i].y);
            }
          } else {
            penDown = false;
          }
        }
        const baseAlpha = !activeMatch ? 0.09 : isSelected ? 0.85 : 0.36;
        ctx.strokeStyle = "rgba(" + rgb + "," + baseAlpha + ")";
        ctx.lineWidth = isSelected ? 2.1 : 1.25;
        if (!isSelected) ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.restore();

        // Traveling light pulse along visible arcs
        if (activeMatch && !prefersReducedMotion) {
          const tPulse = (pulseClock + item.phaseOffset) % 1;
          const idxFloat = tPulse * (projArc.length - 1);
          const idx0 = Math.floor(idxFloat);
          const idx1 = Math.min(idx0 + 1, projArc.length - 1);
          const frac = idxFloat - idx0;
          if (projArc[idx0].vis && projArc[idx1].vis) {
            const px = projArc[idx0].x + (projArc[idx1].x - projArc[idx0].x) * frac;
            const py = projArc[idx0].y + (projArc[idx1].y - projArc[idx0].y) * frac;
            const dotR = isSelected ? 3.2 : 2.2;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(" + rgb + ",0.95)";
            ctx.fill();
          }
        }
      }

      // 8. Project & depth-sort experience pins
      projectedPins = [];
      for (let m = 0; m < markers.length; m++) {
        const item = markers[m];
        const p = projectPoint(
          item.vec[0],
          item.vec[1],
          item.vec[2],
          cosLon,
          sinLon,
          cosLat,
          sinLat
        );
        projectedPins.push({
          exp: item.exp,
          sx: cx + p[0] * R,
          sy: cy - p[1] * R,
          z: p[2]
        });
      }
      projectedPins.sort(function (a, b) {
        return a.z - b.z;
      });

      const pulseWave = (Math.sin(now * 0.0045) + 1) * 0.5;
      const labelQueue = [];

      for (let i = 0; i < projectedPins.length; i++) {
        const pin = projectedPins[i];
        const exp = pin.exp;
        const activeMatch = isRegionVisible(exp);
        const isSelected = exp.id === selectedId;
        const isHovered = exp.id === hoveredId;
        const color = exp.region === "international" ? palette.international : palette.domestic;
        const rgb = exp.region === "international" ? palette.internationalRgb : palette.domesticRgb;

        if (pin.z <= 0.02) {
          // Very subtle ghost dot when on the back hemisphere for selected item
          if (isSelected && activeMatch) {
            ctx.beginPath();
            ctx.arc(pin.sx, pin.sy, 3, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(" + rgb + ",0.16)";
            ctx.fill();
          }
          continue;
        }

        const fade = clamp(pin.z * 2.4, 0.25, 1) * (activeMatch ? 1 : 0.24);

        // Pulsing halo for selected, hovered, or home marker
        if (activeMatch && (isSelected || isHovered || exp.isHome)) {
          const ringR = (isSelected || isHovered ? 9 : 7) + pulseWave * 7;
          ctx.beginPath();
          ctx.arc(pin.sx, pin.sy, ringR, 0, Math.PI * 2);
          ctx.strokeStyle =
            "rgba(" + rgb + "," + ((1 - pulseWave) * (isSelected ? 0.55 : 0.32) * fade).toFixed(3) + ")";
          ctx.lineWidth = isSelected ? 1.8 : 1.2;
          ctx.stroke();
        }

        // Soft glow disc
        ctx.beginPath();
        ctx.arc(pin.sx, pin.sy, isSelected || isHovered ? 7.5 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + rgb + "," + (0.24 * fade).toFixed(3) + ")";
        ctx.fill();

        // Main solid marker
        ctx.beginPath();
        ctx.arc(pin.sx, pin.sy, isSelected || isHovered ? 5.2 : exp.isHome ? 4.6 : 3.9, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + rgb + "," + fade.toFixed(3) + ")";
        ctx.fill();

        // Crisp inner core
        ctx.beginPath();
        ctx.arc(pin.sx, pin.sy, isSelected || isHovered ? 2.1 : 1.6, 0, Math.PI * 2);
        ctx.fillStyle = palette.pinCore;
        ctx.fill();

        if (activeMatch && (isSelected || isHovered || (exp.isHome && pin.z > 0.25))) {
          labelQueue.push({
            pin: pin,
            color: color,
            priority: isHovered ? 3 : isSelected ? 2 : 1
          });
        }
      }

      // Draw city label pills (avoid overlapping pills)
      labelQueue.sort(function (a, b) {
        return b.priority - a.priority;
      });
      const drawnLabels = [];
      for (let i = 0; i < labelQueue.length; i++) {
        const item = labelQueue[i];
        const tooClose = drawnLabels.some(function (other) {
          return (
            Math.abs(other.sx - item.pin.sx) < 76 && Math.abs(other.sy - item.pin.sy) < 28
          );
        });
        if (tooClose) continue;
        drawRoundedPill(
          item.pin.sx,
          item.pin.sy,
          pickText(item.pin.exp.city),
          item.priority >= 2,
          item.color
        );
        drawnLabels.push(item.pin);
      }

      ctx.restore();
    }

    function loop(now) {
      if (isInViewport) {
        render(now);
      } else {
        lastFrameTime = now;
      }
      rafId = window.requestAnimationFrame(loop);
    }

    function findPinAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let best = null;
      let bestDist = 20;

      for (let i = projectedPins.length - 1; i >= 0; i--) {
        const pin = projectedPins[i];
        if (pin.z <= 0.02 || !isRegionVisible(pin.exp)) continue;
        const dist = Math.hypot(pin.sx - x, pin.sy - y);
        if (dist < bestDist) {
          bestDist = dist;
          best = pin;
        }
      }
      return best;
    }

    function updateTooltip(pin) {
      if (!tooltipEl) return;
      if (!pin || isDragging) {
        tooltipEl.hidden = true;
        return;
      }
      const exp = pin.exp;
      const regionTag =
        exp.region === "international" ? regionLabels.international : regionLabels.domestic;
      tooltipEl.innerHTML = "";

      const head = document.createElement("div");
      head.className = "globe-tooltip-head";
      const badge = document.createElement("span");
      badge.className = "globe-tooltip-badge is-" + exp.region;
      badge.textContent = regionTag;
      const city = document.createElement("strong");
      city.textContent = pickText(exp.city) + " · " + pickText(exp.country);
      head.append(badge, city);

      const sub = document.createElement("div");
      sub.className = "globe-tooltip-sub";
      sub.textContent = pickText(exp.title);

      tooltipEl.append(head, sub);
      tooltipEl.hidden = false;

      const x = clamp(pin.sx, 96, cssWidth - 96);
      const y = clamp(pin.sy - 16, 48, cssHeight - 24);
      tooltipEl.style.left = x + "px";
      tooltipEl.style.top = y + "px";
    }

    function onPointerDown(e) {
      isDragging = true;
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      dragMoved = false;
      animState = null;
      velLon = 0;
      velLat = 0;
      canvas.classList.add("is-dragging");
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (err) {}
      }
      updateTooltip(null);
    }

    function onPointerMove(e) {
      if (isDragging && e.pointerId === dragPointerId) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;

        if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 5) {
          dragMoved = true;
        }

        const sensitivity = 180 / Math.max(cssWidth * 0.85, 240);
        const dLon = -dx * sensitivity;
        const dLat = dy * sensitivity;

        camLon = normalizeLon(camLon + dLon);
        camLat = clamp(camLat + dLat, -60, 60);
        velLon = dLon * 0.55;
        velLat = dLat * 0.55;
        return;
      }

      const hit = findPinAt(e.clientX, e.clientY);
      hoveredId = hit ? hit.exp.id : null;
      canvas.style.cursor = hit ? "pointer" : "grab";
      updateTooltip(hit);
    }

    function onPointerUp(e) {
      if (!isDragging || e.pointerId !== dragPointerId) return;
      isDragging = false;
      dragPointerId = null;
      canvas.classList.remove("is-dragging");
      resumeAutoAt = performance.now() + 4500;

      if (!dragMoved) {
        const hit = findPinAt(e.clientX, e.clientY);
        if (hit) {
          selectedId = hit.exp.id;
          startFocusTransition(hit.exp.lng, hit.exp.lat, 700);
          resumeAutoAt = performance.now() + 6500;
          onSelect(hit.exp);
        }
      }
    }

    function onPointerLeave() {
      hoveredId = null;
      if (!isDragging) {
        canvas.style.cursor = "grab";
        updateTooltip(null);
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);

    let resizeObserver = null;
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener("resize", resize);
    }

    let visibilityObserver = null;
    if ("IntersectionObserver" in window) {
      visibilityObserver = new IntersectionObserver(
        function (entries) {
          if (entries[0]) isInViewport = entries[0].isIntersecting;
        },
        { threshold: 0.02 }
      );
      visibilityObserver.observe(canvas);
    }

    resize();
    rafId = window.requestAnimationFrame(loop);

    return {
      focusById: function (id) {
        const target = experiences.find(function (e) {
          return e.id === id;
        });
        if (!target) return;
        selectedId = target.id;
        startFocusTransition(target.lng, target.lat, 760);
        resumeAutoAt = performance.now() + 6500;
      },
      setFilter: function (region) {
        activeRegion = region;
        if (region === "domestic") {
          startFocusTransition(108, 32, 720);
          resumeAutoAt = performance.now() + 5000;
        } else if (region === "international") {
          const firstIntl = experiences.find(function (e) {
            return e.region === "international";
          });
          if (firstIntl) {
            startFocusTransition(firstIntl.lng, firstIntl.lat, 760);
            resumeAutoAt = performance.now() + 5000;
          }
        }
      },
      setView: function (lng, lat) {
        startFocusTransition(lng, lat, 760);
        resumeAutoAt = performance.now() + 5000;
      },
      toggleAutoRotate: function () {
        autoRotate = !autoRotate;
        if (autoRotate) resumeAutoAt = 0;
        return autoRotate;
      },
      isAutoRotating: function () {
        return autoRotate;
      },
      refreshTheme: function () {
        palette = getThemePalette();
      },
      setLanguage: function (lang, labels) {
        currentLang = lang || "zh";
        if (labels) regionLabels = labels;
      },
      destroy: function () {
        if (rafId) window.cancelAnimationFrame(rafId);
        canvas.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointerleave", onPointerLeave);
        if (resizeObserver) resizeObserver.disconnect();
        if (visibilityObserver) visibilityObserver.disconnect();
      }
    };
  };
})();
