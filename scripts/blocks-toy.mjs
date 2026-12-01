import Matter from "matter-js";

const { Engine, Bodies, Body, Composite, Constraint, Vector } = Matter;

const BLOCK_DEFS = [
  { id: "base", cls: "b-base", shape: "rect", w: 126, h: 50, label: "Bloco oliva largo" },
  { id: "mid", cls: "b-mid", shape: "rect", w: 102, h: 50, label: "Bloco areia" },
  { id: "clay", cls: "b-clay", shape: "rect", w: 82, h: 50, label: "Bloco argila" },
  { id: "cube", cls: "b-cube", shape: "rect", w: 58, h: 58, label: "Cubo sálvia" },
  { id: "pillar", cls: "b-pillar", shape: "rect", w: 46, h: 74, label: "Pilar de madeira" },
  { id: "roof", cls: "b-roof", shape: "tri", w: 92, h: 56, label: "Telhado de madeira" },
];

function createBlockEl(def) {
  const el = document.createElement("div");
  el.className = "wood-block " + def.cls;
  el.style.width = def.w + "px";
  el.style.height = def.h + "px";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", def.label);
  return el;
}

export function mountBlocks(stage, statusEl, resetBtn) {
  if (!stage || stage.dataset.mounted) return;
  stage.dataset.mounted = "1";

  const engine = Engine.create({
    gravity: { x: 0, y: 1.55, scale: 0.001 },
    positionIterations: 10,
    velocityIterations: 8,
  });
  const world = engine.world;

  let width = Math.max(stage.clientWidth, 320);
  const height = Math.max(stage.clientHeight, 320);
  const wallT = 80;

  let floor = Bodies.rectangle(width / 2, height + wallT / 2 - 2, width + wallT * 2, wallT, {
    isStatic: true,
    friction: 0.9,
    restitution: 0.2,
  });
  let leftWall = Bodies.rectangle(-wallT / 2, height / 2, wallT, height * 3, { isStatic: true, restitution: 0.35 });
  let rightWall = Bodies.rectangle(width + wallT / 2, height / 2, wallT, height * 3, { isStatic: true, restitution: 0.35 });
  let ceiling = Bodies.rectangle(width / 2, -wallT * 1.5, width + wallT * 2, wallT, { isStatic: true, restitution: 0.2 });
  Composite.add(world, [floor, leftWall, rightWall, ceiling]);

  const items = [];
  let zTop = 10;

  function makeBodies() {
    for (const it of items) {
      Composite.remove(world, it.body);
      it.el.remove();
    }
    items.length = 0;

    width = Math.max(stage.clientWidth, 320);
    const cols = Math.min(BLOCK_DEFS.length, Math.max(3, Math.floor(width / 96)));
    const slotW = (width - 24) / cols;

    BLOCK_DEFS.forEach((def, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = Math.min(Math.max(def.w / 2 + 12, 12 + slotW * (col + 0.5)), width - def.w / 2 - 12);
      const y = height - 42 - row * 78 - (i % 2) * 14;

      const common = {
        friction: 0.72,
        frictionStatic: 0.88,
        frictionAir: 0.012,
        restitution: 0.26,
        density: 0.0022,
        chamfer: def.shape === "rect" ? { radius: 7 } : undefined,
      };

      let body;
      if (def.shape === "tri") {
        // Isosceles triangle vertices centered around centroid (0, +h/6)
        const verts = [
          { x: 0, y: -def.h * (2 / 3) },
          { x: def.w / 2, y: def.h * (1 / 3) },
          { x: -def.w / 2, y: def.h * (1 / 3) },
        ];
        body = Bodies.fromVertices(x, y, [verts], { ...common, chamfer: undefined }, true);
      } else {
        body = Bodies.rectangle(x, y, def.w, def.h, common);
      }

      const el = createBlockEl(def);
      stage.appendChild(el);
      Composite.add(world, body);
      const item = { def, body, el };
      bindPointer(item);
      items.push(item);
    });

    if (statusEl) statusEl.textContent = "Arraste, empilhe ou jogue os blocos";
  }

  let activeDrag = null;

  function stagePoint(e) {
    const rect = stage.getBoundingClientRect();
    return {
      x: Math.min(Math.max(8, e.clientX - rect.left), width - 8),
      y: Math.min(Math.max(-40, e.clientY - rect.top), height - 8),
    };
  }

  function bindPointer(item) {
    const { el, body } = item;
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (activeDrag) releaseDrag();
      const pt = stagePoint(e);
      const localOffset = Vector.rotate(Vector.sub(pt, body.position), -body.angle);
      const spring = Constraint.create({
        pointA: { x: pt.x, y: pt.y },
        bodyB: body,
        pointB: localOffset,
        stiffness: 0.24,
        damping: 0.16,
        length: 0,
      });
      Composite.add(world, spring);
      el.classList.add("is-dragging");
      el.style.zIndex = String(++zTop);
      el.setPointerCapture(e.pointerId);
      activeDrag = { item, spring, pointerId: e.pointerId };
    });

    el.addEventListener("pointermove", (e) => {
      if (!activeDrag || activeDrag.item !== item || activeDrag.pointerId !== e.pointerId) return;
      const pt = stagePoint(e);
      activeDrag.spring.pointA.x = pt.x;
      activeDrag.spring.pointA.y = pt.y;
    });

    const onEnd = (e) => {
      if (!activeDrag || activeDrag.item !== item || activeDrag.pointerId !== e.pointerId) return;
      releaseDrag();
    };
    el.addEventListener("pointerup", onEnd);
    el.addEventListener("pointercancel", onEnd);
  }

  function releaseDrag() {
    if (!activeDrag) return;
    const { item, spring } = activeDrag;
    Composite.remove(world, spring);
    item.el.classList.remove("is-dragging");
    // Cap max throw speed so blocks stay playful and controllable
    const v = item.body.velocity;
    const speed = Math.hypot(v.x, v.y);
    if (speed > 24) {
      Body.setVelocity(item.body, { x: (v.x / speed) * 24, y: (v.y / speed) * 24 });
    }
    activeDrag = null;
  }

  function updateBounds() {
    const nextW = Math.max(stage.clientWidth, 320);
    if (Math.abs(nextW - width) < 4) return;
    width = nextW;
    Body.setPosition(floor, { x: width / 2, y: height + wallT / 2 - 2 });
    Body.setPosition(rightWall, { x: width + wallT / 2, y: height / 2 });
    Body.setPosition(ceiling, { x: width / 2, y: -wallT * 1.5 });
  }

  let raf = 0;
  let lastTime = performance.now();
  let statusTick = 0;

  function loop(now) {
    if (!stage.isConnected) {
      cancelAnimationFrame(raf);
      return;
    }
    const dt = Math.min(now - lastTime, 33.3);
    lastTime = now;
    Engine.update(engine, dt);

    for (const { def, body, el } of items) {
      const cx = body.position.x - def.w / 2;
      // For triangle, Matter.js body.position is at centroid (2/3 down from apex)
      const cy = def.shape === "tri" ? body.position.y - def.h * (2 / 3) : body.position.y - def.h / 2;
      el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) rotate(${body.angle.toFixed(3)}rad)`;
    }

    if (++statusTick % 20 === 0 && statusEl && !activeDrag) {
      const elevated = items.filter((it) => {
        const speed = Math.hypot(it.body.velocity.x, it.body.velocity.y);
        return speed < 0.8 && it.body.position.y < height - 56;
      }).length;
      if (elevated >= 4) statusEl.textContent = "Torre em equilíbrio!";
      else if (elevated >= 2) statusEl.textContent = `Torre com ${elevated + 1} blocos`;
      else statusEl.textContent = "Arraste, empilhe ou jogue os blocos";
    }

    raf = requestAnimationFrame(loop);
  }

  if (resetBtn) resetBtn.onclick = () => { releaseDrag(); makeBodies(); };
  window.addEventListener("resize", updateBounds);
  makeBodies();
  raf = requestAnimationFrame(loop);
}

window.VincularMountBlocks = mountBlocks;
