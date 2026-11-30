/**
 * Deterministic City Layout Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * Computes stable, collision-free 3D positions for:
 *   • Central HQ at (0, 0, 0)
 *   • Districts in a generous, well-separated ring around HQ
 *   • Skill towers arranged inside each district with guaranteed clearance
 *   • Floating project landmarks weighted above linked Skill Towers + 3D repulsion
 *     across 4 staggered elevation tiers
 *   • Orbiting technology satellites anchored around their primary project
 *   • Optional manual overrides (`overrides`) supported for CMS controls
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { CityGraph, CityNode, CityPositionOverride } from "./types";

const HQ_CLEARANCE_RADIUS = 6.4;
const MIN_SKILL_SPACING = 2.05;
const MIN_PROJECT_SPACING = 5.8;
const ELEVATION_TIERS = [5.6, 7.2, 8.8, 10.4] as const;

export function computeDeterministicCityLayout(
  graph: CityGraph,
  overrides?: Record<string, CityPositionOverride>
): void {
  const districts = graph.nodes.filter((n) => n.type === "district");
  const skills = graph.nodes.filter((n) => n.type === "skill");
  const projects = graph.nodes.filter((n) => n.type === "project");
  const techs = graph.nodes.filter((n) => n.type === "technology");

  // 1. Central HQ
  const hq = graph.nodes.find((n) => n.type === "hq");
  if (hq) {
    const ov = overrides?.[hq.id];
    hq.position = { x: ov?.x ?? 0, y: ov?.y ?? 0, z: ov?.z ?? 0 };
  }

  // 2. Districts arranged evenly around HQ (~40% wider spacing for clear breathing room)
  const districtCount = Math.max(1, districts.length);
  const districtRingRadius = Math.max(15.8, districtCount * 3.15);

  districts.forEach((d, idx) => {
    const angle = (idx * Math.PI * 2) / districtCount + 0.32;
    const outX = Math.sin(angle);
    const outZ = Math.cos(angle);
    d.outDir = { x: outX, z: outZ };

    const districtSkills = skills.filter((s) => s.districtId === d.id);
    const k = districtSkills.length;

    // Guarantee non-overlapping skill tower ring inside district
    const skillOrbitR =
      k <= 1 ? 0 : Math.max(1.75, (k * MIN_SKILL_SPACING) / (Math.PI * 2));
    d.platformRadius = Math.max(2.9, skillOrbitR + 1.45);

    const ov = overrides?.[d.id];
    d.position = {
      x: ov?.x ?? outX * districtRingRadius,
      y: ov?.y ?? 0,
      z: ov?.z ?? outZ * districtRingRadius,
    };

    // Place each skill building inside the district
    districtSkills.forEach((s, j) => {
      const sOv = overrides?.[s.id];
      if (sOv) {
        s.position = { x: sOv.x, y: sOv.y ?? 0, z: sOv.z };
        return;
      }

      if (k === 1) {
        s.position = { x: d.position.x, y: 0, z: d.position.z };
      } else {
        const sAngle = (j * Math.PI * 2) / k + angle * 0.5 + 0.4;
        s.position = {
          x: d.position.x + Math.sin(sAngle) * skillOrbitR,
          y: 0,
          z: d.position.z + Math.cos(sAngle) * skillOrbitR,
        };
      }
    });
  });

  // 3. Floating Project Landmarks
  // Position each project above the weighted centroid of its linked Skill Towers
  // (falling back to connected districts or an open radial corridor if HQ-only).
  let hqAnchoredCount = 0;

  projects.forEach((p, idx) => {
    const ov = overrides?.[p.id];
    const baseElevation = ELEVATION_TIERS[idx % ELEVATION_TIERS.length]!;

    if (ov) {
      p.position = { x: ov.x, y: ov.y ?? baseElevation, z: ov.z };
      return;
    }

    const neighborIds = Array.from(graph.adjacency.get(p.id) || []);
    const skillAnchors: CityNode[] = [];
    const districtAnchors: CityNode[] = [];

    for (const nid of neighborIds) {
      const nb = graph.nodeMap.get(nid);
      if (!nb) continue;
      if (nb.type === "skill") skillAnchors.push(nb);
      else if (nb.type === "district") districtAnchors.push(nb);
    }

    if (skillAnchors.length > 0 || districtAnchors.length > 0) {
      let wx = 0;
      let wz = 0;
      let totalWeight = 0;

      for (const s of skillAnchors) {
        wx += s.position.x * 2.0;
        wz += s.position.z * 2.0;
        totalWeight += 2.0;
      }
      for (const d of districtAnchors) {
        const dWeight = skillAnchors.length > 0 ? 0.65 : 1.5;
        wx += d.position.x * dWeight;
        wz += d.position.z * dWeight;
        totalWeight += dWeight;
      }

      const cx = wx / totalWeight;
      const cz = wz / totalWeight;
      p.position = {
        x: cx * 0.96,
        y: baseElevation,
        z: cz * 0.96,
      };
    } else {
      // Anchor at a clear radial corridor between districts (no overlap with HQ)
      const angle = (hqAnchoredCount * Math.PI * 2) / Math.max(3, districtCount) - 0.35;
      hqAnchoredCount += 1;
      const r = 9.8;
      p.position = {
        x: Math.sin(angle) * r,
        y: baseElevation,
        z: Math.cos(angle) * r,
      };
    }
  });

  // Iterative 3D minimum-separation repulsion pass & HQ clearance
  for (let iter = 0; iter < 75; iter++) {
    for (let i = 0; i < projects.length; i++) {
      const a = projects[i]!;
      if (overrides?.[a.id]) continue;

      // Maintain minimum radial clearance from central HQ spire
      const hqDist = Math.hypot(a.position.x, a.position.z);
      if (hqDist < HQ_CLEARANCE_RADIUS) {
        const pushAngle = hqDist > 0.001 ? Math.atan2(a.position.x, a.position.z) : i * 1.7;
        a.position.x = Math.sin(pushAngle) * HQ_CLEARANCE_RADIUS;
        a.position.z = Math.cos(pushAngle) * HQ_CLEARANCE_RADIUS;
      }

      // Repel overlapping project landmarks in 3D space
      for (let j = i + 1; j < projects.length; j++) {
        const b = projects[j]!;
        const dx = a.position.x - b.position.x;
        const dy = a.position.y - b.position.y;
        const dz = a.position.z - b.position.z;
        const dist3D = Math.hypot(dx, dy * 0.6, dz);
        const horizDist = Math.hypot(dx, dz);

        if (dist3D < MIN_PROJECT_SPACING || horizDist < MIN_PROJECT_SPACING * 0.72) {
          const safeHoriz = horizDist > 0.001 ? horizDist : 0.001;
          const deficit = Math.max(
            MIN_PROJECT_SPACING - dist3D,
            MIN_PROJECT_SPACING * 0.72 - horizDist
          );
          const push = (deficit * 0.32) / safeHoriz;
          const px = (horizDist > 0.001 ? dx : Math.cos(i + j * 1.3)) * push;
          const pz = (horizDist > 0.001 ? dz : Math.sin(i + j * 1.3)) * push;
          a.position.x += px;
          a.position.z += pz;
          if (!overrides?.[b.id]) {
            b.position.x -= px;
            b.position.z -= pz;
          }
        }
      }
    }
  }

  // 4. Technology Satellites orbiting their connected projects
  const techOrbitCounts = new Map<string, number>();

  techs.forEach((t) => {
    const ov = overrides?.[t.id];
    const projId = t.primaryProjectId;
    const parentProj = projId ? graph.nodeMap.get(projId) : undefined;

    if (parentProj) {
      const currentIdx = techOrbitCounts.get(parentProj.id) || 0;
      techOrbitCounts.set(parentProj.id, currentIdx + 1);

      const siblings = techs.filter((x) => x.primaryProjectId === parentProj.id).length;
      const angle = (currentIdx * Math.PI * 2) / Math.max(1, siblings) + 0.85;
      const orbitR = 1.65;
      const yOff = 0.45 + (currentIdx % 2) * 0.3;

      t.orbitAngle = angle;
      t.orbitRadius = orbitR;
      t.orbitYOffset = yOff;

      t.position = {
        x: ov?.x ?? parentProj.position.x + Math.cos(angle) * orbitR,
        y: ov?.y ?? parentProj.position.y + yOff,
        z: ov?.z ?? parentProj.position.z + Math.sin(angle) * orbitR,
      };
    } else {
      t.position = { x: ov?.x ?? 4, y: ov?.y ?? 5, z: ov?.z ?? 4 };
    }
  });
}
