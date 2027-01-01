<script setup lang="ts">
/**
 * The declaration in the middle, two rings around it — each two thirds of a circle, so
 * they read as orbits rather than brackets.
 *
 * Arrows carry the FLOW TOWARD THE CONSUMER: SQL, a remote Frond and a mirrored API
 * SUPPLY, so they arrive; the surface SERVES, so it publishes outward. One stream, right
 * to left, and the Frond is what it crosses.
 *
 * NOTHING touches the Frond. Every arrow runs between its own ring and the outside: the
 * surface publishes outward, the supply arrives at the port. The core never talks to SQL
 * and never emits a route — it hands over at a ring, and the ring is where the arrow
 * stops. A head landing on the circle would claim the opposite.
 *
 * Both rings are drawn with the same stroke. A dotted outer ring was tried to say "you
 * did not write this one" and reverted: a discontinuous line reads as OPTIONAL before it
 * reads as generated, so it carried the wrong claim. That distinction belongs to the
 * prose, which states it a paragraph above.
 *
 * The prose is the page's job. This holds eight words. Drawn with rough.js through
 * `roughHand()`, which runs during SSR.
 */
const { t } = useI18n();
const { circle, arc, arrow } = roughHand();

const CX = 520;
const CY = 330;
const CORE = 196;
const SURFACE = 620; // outer ring — two thirds, its gap on the right
const PORTS = 372; // inner ring — two thirds, its gap on the left

/** Degrees, y-down: 180 is due left, 0 due right. */
const DOORS = [
  { deg: 210, label: 'call envelope' },
  { deg: 186, label: 'REST' },
  { deg: 150, label: 'GraphQL' },
] as const;

const DRIVEN = [
  { deg: -45, label: 'SQL' },
  { deg: 6, label: 'remotes:' },
  { deg: 45, label: 'Mirror' },
] as const;

const rad = (d: number) => (d * Math.PI) / 180;
const at = (deg: number, r: number) => ({
  x: CX + r * Math.cos(rad(deg)),
  y: CY + r * Math.sin(rad(deg)),
});

const shapes = {
  core: circle(CX, CY, CORE, 1),
  surface: arc(CX, CY, SURFACE, 60, 300, 11),
  ports: arc(CX, CY, PORTS, -120, 120, 17),
};

/**
 * Out to the consumer, or in from the supply — and it stops ON its ring either way.
 *
 * `arc` takes a DIAMETER and `at` a radius, so the ring sits at `ring / 2`: the end that
 * belongs to it is exactly there, not six pixels inside it. It was, and every arrow ended
 * in open space beside the line it was supposed to touch.
 */
const stream = (
  list: readonly { deg: number; label: string }[],
  ring: number,
  outward: boolean,
  seed0: number,
) =>
  list.map((ray, i) => {
    const onRing = at(ray.deg, ring / 2);
    const word = at(ray.deg, ring / 2 + 58);
    const [from, to] = outward ? [onRing, word] : [word, onRing];

    return {
      ...ray,
      paths: arrow(from.x, from.y, to.x, to.y, seed0 + i * 3),
      tip: at(ray.deg, ring / 2 + 70),
    };
  });

const facades = stream(DOORS, SURFACE, true, 40);
const driven = stream(DRIVEN, PORTS, false, 70);
</script>

<template>
  <div class="not-prose my-2">
    <svg
      data-diagram="core-and-arcs"
      viewBox="30 40 940 590"
      class="hand-svg w-full h-auto"
      role="img"
      :aria-label="t('diagram.arcs.core')"
    >
      <path v-for="(d, i) in shapes.surface" :key="'s' + i" :d="d" class="hand-faint" />
      <path v-for="(d, i) in shapes.ports" :key="'p' + i" :d="d" class="hand-faint" />

      <template v-for="ray in driven" :key="ray.label">
        <path v-for="(d, i) in ray.paths" :key="i" :d="d" class="hand-ink" />
        <text :x="ray.tip.x + 6" :y="ray.tip.y + 5" class="hand-members">
          {{ ray.label }}
        </text>
      </template>

      <template v-for="facade in facades" :key="facade.label">
        <path v-for="(d, i) in facade.paths" :key="i" :d="d" class="hand-accent" />
        <text
          :x="facade.tip.x - 6"
          :y="facade.tip.y + 5"
          text-anchor="end"
          class="hand-members"
        >
          {{ facade.label }}
        </text>
      </template>

      <path v-for="(d, i) in shapes.core" :key="'c' + i" :d="d" class="hand-ink" />
      <text x="520" y="336" text-anchor="middle" class="hand-title">
        {{ t('diagram.arcs.core') }}
      </text>

      <text x="258" y="96" text-anchor="middle" class="hand-note">
        {{ t('diagram.arcs.surface') }}
      </text>

      <text x="694" y="566" text-anchor="middle" class="hand-note">
        {{ t('diagram.arcs.ports') }}
      </text>
    </svg>
  </div>
</template>
