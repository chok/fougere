<script setup lang="ts">
import { PackageManager } from '@fougere/cli/package-manager';

/**
 * One step of the tutorial: the project in an editor, the tasks that change it right under, then the commands that run it.
 */
interface Line {
  text: string;
  added: boolean;
}
interface Task {
  files: string[];
  do: string;
  doWith?: Record<string, string>;
  why: string;
}
interface Step {
  step: number;
  name: string;
  heading: string;
  lede: string;
  next: string;
  todo: Task[];
  files: { path: string; state: string }[];
  code: { path: string; state: string; lines: Line[] }[];
  tryIt?: {
    command: string;
    said: Record<string, string>;
    output: string;
    notice?: string;
    log?: string;
    printedBy?: Record<string, string>;
  };
  install?: Record<string, string>;
  start?: Record<string, string>;
  links: { title: string; path: string }[];
}

const props = defineProps<{
  step: Step;
  steps: { path: string; step: number; name: string }[];
}>();

// The docs' code groups and the home line keep the reader's package manager under this key, as a tab index.
const managers = PackageManager.names;
const tab = useState<string>('code-group-pm', () => '0');
onMounted(() => {
  try {
    tab.value = localStorage.getItem('code-group-pm') ?? tab.value;
  } catch {
    /* storage refused: npm, for this visit */
  }
});
const choose = (index: number) => {
  tab.value = String(index);
  try {
    localStorage.setItem('code-group-pm', tab.value);
  } catch {
    /* storage refused: the choice lasts the visit */
  }
};
const manager = computed(() => managers[Number(tab.value)] ?? 'npm');
const said = computed(
  () => props.step.tryIt?.said[manager.value] ?? props.step.tryIt?.command,
);
const install = computed(() => props.step.install?.[manager.value]);
const start = computed(() => props.step.start?.[manager.value]);
/** What the reader copies: a command in their package manager's words, or the file open in the editor. */
const copied = ref<string | null>(null);
async function copy(what: string, text: string) {
  await navigator.clipboard.writeText(text);
  copied.value = what;
  setTimeout(() => {
    if (copied.value === what) copied.value = null;
  }, 1600);
}
const openedText = () =>
  props.step.code
    .find((file) => file.path === opened.value)
    ?.lines.map((line) => line.text)
    .join('\n') ?? '';
const variesByManager = computed(
  () => new Set(Object.values(props.step.tryIt?.said ?? {})).size > 1,
);

/** The file open in the editor: the first this step touched, until the reader opens another. */
// A manifest opens on demand, never first: what it gained is the install line above.
const touched = computed(() =>
  props.step.code.filter((file) => file.state && !file.path.endsWith('package.json')),
);
const firstOpened = () => props.step.todo[0]?.files[0] ?? touched.value[0]?.path;
const opened = ref<string | undefined>(firstOpened());
watch(
  () => props.step.step,
  () => {
    opened.value = firstOpened();
  },
);
const open = (path: string) => {
  if (!props.step.code.some((file) => file.path === path)) return;
  opened.value = path;
};

/** The tasks the reader ticked, kept in this browser as `<step>:<task>`. */
const done = ref(new Set<string>());
onMounted(() => {
  try {
    done.value = new Set(
      JSON.parse(localStorage.getItem('tutorial-done') ?? '[]') as string[],
    );
  } catch {
    /* storage refused: nothing ticked, for this visit */
  }
});
const keyOf = (at: number) => `${props.step.step}:${at}`;
const isDone = (at: number) => done.value.has(keyOf(at));

/** The task the editor shows: the one the reader clicked, or else the first not ticked. */
const chosen = ref<number | null>(null);
watch(
  () => props.step.step,
  () => {
    chosen.value = null;
  },
);
const current = computed(
  () => chosen.value ?? props.step.todo.findIndex((_, at) => !isDone(at)),
);
watch(current, (at) => {
  const file = props.step.todo[at]?.files[0];
  if (file) open(file);
});
function tick(at: number) {
  const next = new Set(done.value);
  if (!next.delete(keyOf(at))) next.add(keyOf(at));
  done.value = next;
  chosen.value = null;
  try {
    localStorage.setItem('tutorial-done', JSON.stringify([...next]));
  } catch {
    /* storage refused: the ticks last the visit */
  }
}

/** Moves an explanation left by what it would overflow, so the page never scrolls sideways. */
function place(event: Event) {
  const tip = (event.currentTarget as HTMLElement)
    .closest('.why')
    ?.querySelector<HTMLElement>('.tip');
  if (!tip) return;
  tip.style.setProperty('--shift', '0px');
  requestAnimationFrame(() => {
    const overflow =
      tip.getBoundingClientRect().right - (document.documentElement.clientWidth - 16);
    if (overflow > 0) tip.style.setProperty('--shift', `${-overflow}px`);
  });
}

/** The `?` whose explanation stays open after a click, until the next click elsewhere. */
const pinned = ref<number | null>(null);
const unpin = () => {
  pinned.value = null;
};
onMounted(() => addEventListener('click', unpin));
onBeforeUnmount(() => removeEventListener('click', unpin));

const inline = (text: string) =>
  text
    .replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');

const emphasized = (text: string) =>
  text
    .replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');

const heading = computed(() => emphasized(props.step.heading));

/** The files as a tree, folders first in reading order, each file with what this step did to it. */
const tree = computed(() => {
  type Node = {
    dirs: Map<string, Node>;
    files: { name: string; state: string; path: string }[];
  };
  const root: Node = { dirs: new Map(), files: [] };
  for (const { path, state } of props.step.files) {
    const parts = path.split('/');
    const name = parts.pop()!;
    let node = root;
    for (const part of parts) {
      if (!node.dirs.has(part)) node.dirs.set(part, { dirs: new Map(), files: [] });
      node = node.dirs.get(part)!;
    }
    if (name) node.files.push({ name, state, path });
  }
  const rows: {
    depth: number;
    name: string;
    dir: boolean;
    state: string;
    path?: string;
  }[] = [];
  const walk = (node: Node, depth: number) => {
    for (const [name, child] of node.dirs) {
      rows.push({ depth, name: `${name}/`, dir: true, state: '' });
      walk(child, depth + 1);
    }
    for (const file of node.files)
      rows.push({
        depth,
        name: file.name,
        dir: false,
        state: file.state,
        path: file.path,
      });
  };
  walk(root, 0);

  return rows;
});

const KEYWORDS = new Set([
  'export',
  'default',
  'class',
  'extends',
  'implements',
  'abstract',
  'async',
  'await',
  'const',
  'return',
  'throw',
  'if',
  'private',
  'constructor',
  'import',
  'from',
  'type',
  'new',
]);
const escaped = (text: string) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
const highlight = (text: string) =>
  text
    .split(/('[^']*'|\b[a-z]+\b)/)
    .map((token) => {
      if (token.startsWith("'")) return `<span class="str">${escaped(token)}</span>`;

      return KEYWORDS.has(token) ? `<span class="kw">${token}</span>` : escaped(token);
    })
    .join('');

/** The file open in the editor, each line with its indent apart so a wrapped line hangs under its own start. */
const openedFile = computed(() =>
  props.step.code.find((file) => file.path === opened.value),
);
const openedLines = computed(
  () =>
    openedFile.value?.lines.map((line) => {
      const indent = line.text.match(/^ */)![0].length;

      return { indent, html: highlight(line.text.slice(indent)), added: line.added };
    }) ?? [],
);
const crumbs = computed(() => opened.value?.split('/') ?? []);

/** As tall as the longest file the tasks open, so moving from one task to the next never moves the page. */
const editorLines = computed(() =>
  Math.max(
    8,
    ...props.step.todo
      .flatMap((task) => task.files)
      .map(
        (path) => props.step.code.find((file) => file.path === path)?.lines.length ?? 0,
      ),
  ),
);

/** The gestures of this step, in the order the reader makes them: each section's heading carries its rank. */
const gestures = computed(() =>
  [
    props.step.install && 'install',
    props.step.todo.length && 'edit',
    props.step.start && 'start',
    props.step.tryIt && 'try',
  ].filter(Boolean),
);
const rankOf = (gesture: string) =>
  gestures.value.length > 1 ? gestures.value.indexOf(gesture) + 1 : '';

const index = computed(() =>
  props.steps.findIndex((one) => one.step === props.step.step),
);
const previous = computed(() => props.steps[index.value - 1]);
const next = computed(() => props.steps[index.value + 1]);

function onKey(event: KeyboardEvent) {
  if (event.target instanceof HTMLElement && /input|textarea/i.test(event.target.tagName))
    return;
  if (event.key === 'ArrowLeft' && previous.value) navigateTo(previous.value.path);
  if (event.key === 'ArrowRight' && next.value) navigateTo(next.value.path);
}
onMounted(() => addEventListener('keydown', onKey));
// On a phone the path scrolls: the step being read is brought into view, not left past the edge.
onMounted(() =>
  document
    .querySelector('.steps [aria-current]')
    ?.scrollIntoView({ inline: 'center', block: 'nearest' }),
);
onBeforeUnmount(() => removeEventListener('keydown', onKey));
</script>

<template>
  <div class="tutorial">
    <nav class="steps" aria-label="Tutorial steps">
      <ol>
        <li v-for="one in steps" :key="one.path">
          <NuxtLink
            :to="one.path"
            :class="{ seen: one.step < step.step }"
            :aria-current="one.step === step.step ? 'step' : undefined"
          >
            {{ one.name }}
          </NuxtLink>
        </li>
      </ol>
    </nav>

    <section class="intro">
      <h1 v-html="heading" />
      <p class="lede" v-html="inline(step.lede)" />
    </section>

    <section v-if="install" class="run first">
      <h2>
        <span v-if="rankOf('install')" class="rank">{{ rankOf('install') }}</span
        >Install
      </h2>
      <div class="term">
        <div class="head">
          <div class="managers" role="tablist" aria-label="Package manager">
            <button
              v-for="(name, at) in managers"
              :key="name"
              type="button"
              role="tab"
              :aria-selected="manager === name"
              @click="choose(at)"
            >
              {{ name }}
            </button>
          </div>
          <button type="button" class="copy" @click="copy('install', install!)">
            {{ copied === 'install' ? 'Copied' : 'Copy' }}
          </button>
        </div>
        <pre><span class="prompt">$ </span>{{ install }}</pre>
      </div>
    </section>

    <section class="run" :class="{ first: !install }">
      <h2 v-if="step.todo.length">
        <span v-if="rankOf('edit')" class="rank">{{ rankOf('edit') }}</span
        >Edit the files
      </h2>
      <div class="bench">
        <div class="editor" :class="{ alone: !step.todo.length }">
          <nav class="tree" aria-label="Your project">
            <h2>Your project</h2>
            <ul>
              <li v-for="(row, r) in tree" :key="r" :class="{ touched: row.state }">
                <i
                  v-for="d in row.depth"
                  :key="d"
                  class="guide"
                  :style="{ left: `${21 + (d - 1) * 11}px` }"
                />
                <div v-if="row.dir" class="row folder" :style="{ '--depth': row.depth }">
                  {{ row.name }}
                </div>
                <button
                  v-else
                  type="button"
                  class="row file"
                  :style="{ '--depth': row.depth }"
                  :aria-current="row.path === opened"
                  @click="row.path && open(row.path)"
                >
                  {{ row.name }}<i v-if="row.state" class="dot" :class="row.state" />
                </button>
              </li>
            </ul>
            <div class="legend">
              <span
                v-for="state in ['new', 'changed', 'moved'].filter((one) =>
                  step.files.some((file) => file.state === one),
                )"
                :key="state"
                ><i class="dot" :class="state" />{{ state }}</span
              >
            </div>
          </nav>
          <div class="code">
            <div class="head">
              <div class="path">
                <span v-for="(part, at) in crumbs.slice(0, -1)" :key="at" class="dir"
                  >{{ part }}<i>/</i></span
                ><b>{{ crumbs.at(-1) }}</b>
              </div>
              <button type="button" class="copy" @click="copy('file', openedText())">
                {{ copied === 'file' ? 'Copied' : 'Copy' }}
              </button>
            </div>
            <div
              :key="opened"
              class="source"
              :style="{ minHeight: `${editorLines * 20 + 32}px` }"
            >
              <div class="lines">
                <div
                  v-for="(line, l) in openedLines"
                  :key="l"
                  class="line"
                  :class="{ added: line.added }"
                  :style="{ '--indent': line.indent }"
                >
                  <span class="no">{{ l + 1 }}</span
                  ><span class="text" v-html="line.html || ' '" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <ol v-if="step.todo.length" class="tasks">
          <li
            v-for="(task, at) in step.todo"
            :key="at"
            class="task"
            :class="{ current: at === current, done: isDone(at) }"
            @click="tick(at)"
          >
            <div class="where">
              <label class="box" @click.stop>
                <input
                  type="checkbox"
                  :checked="isDone(at)"
                  aria-label="Done"
                  @change="tick(at)"
                />
                <svg viewBox="0 0 28 28" aria-hidden="true">
                  <path
                    pathLength="1"
                    d="M4 16.5c2.1 1.5 3.9 3.8 5.6 7C12.9 15.6 18.4 7.2 26.8 1.4"
                  />
                </svg>
              </label>
              <span class="name">{{ task.files[0]?.split('/').pop() }}</span>
            </div>
            <p class="say">
              <span>
                <span class="do" v-html="inline(task.doWith?.[manager] ?? task.do)" />
                <span
                  class="why"
                  :class="{ open: pinned === at }"
                  @mouseenter="place"
                  @focusin="place"
                >
                  <button
                    type="button"
                    class="q"
                    aria-label="Why"
                    @click.stop="
                      (event) => {
                        pinned = pinned === at ? null : at;
                        place(event);
                      }
                    "
                  >
                    ?
                  </button>
                  <span
                    class="tip"
                    role="tooltip"
                    @click.stop
                    v-html="inline(task.why)"
                  />
                </span>
              </span>
            </p>
          </li>
        </ol>
      </div>
    </section>

    <section v-if="start" class="run">
      <h2>
        <span v-if="rankOf('start')" class="rank">{{ rankOf('start') }}</span
        >Start it
      </h2>
      <div class="term">
        <div class="head">
          <div class="managers" role="tablist" aria-label="Package manager">
            <button
              v-for="(name, at) in managers"
              :key="name"
              type="button"
              role="tab"
              :aria-selected="manager === name"
              @click="choose(at)"
            >
              {{ name }}
            </button>
          </div>
          <button type="button" class="copy" @click="copy('start', start!)">
            {{ copied === 'start' ? 'Copied' : 'Copy' }}
          </button>
        </div>
        <pre><span class="prompt">$ </span>{{ start }}</pre>
      </div>
    </section>

    <section v-if="step.tryIt" class="run">
      <h2>
        <span v-if="rankOf('try')" class="rank">{{ rankOf('try') }}</span
        >Try it
      </h2>
      <div class="term">
        <div class="head">
          <div
            v-if="variesByManager"
            class="managers"
            role="tablist"
            aria-label="Package manager"
          >
            <button
              v-for="(name, at) in managers"
              :key="name"
              type="button"
              role="tab"
              :aria-selected="manager === name"
              @click="choose(at)"
            >
              {{ name }}
            </button>
          </div>
          <span v-else class="label">Terminal</span>
          <button type="button" class="copy" @click="copy('try', said!)">
            {{ copied === 'try' ? 'Copied' : 'Copy' }}
          </button>
        </div>
        <pre><template v-for="(line, at) in said!.split('\n')" :key="at"><span class="prompt">$ </span>{{ line }}
</template><span class="out">{{ step.tryIt.output }}</span><template v-if="step.tryIt.log">
<span class="note"># in the terminal running {{ step.tryIt.printedBy?.[manager] }}</span>
<span class="out">{{ step.tryIt.log }}</span></template></pre>
      </div>
      <p v-if="step.tryIt.notice" class="notice" v-html="inline(step.tryIt.notice)" />
    </section>

    <section v-if="step.next" class="run">
      <p class="notice" v-html="inline(step.next)" />
    </section>

    <nav class="after" :class="{ two: !previous }" aria-label="Continue">
      <NuxtLink v-if="previous" class="cell" :to="previous.path"
        ><small>← Previous</small><strong>{{ previous.name }}</strong></NuxtLink
      >
      <div v-if="step.links.length" class="cell further">
        <small>Go further</small>
        <span class="links">
          <NuxtLink v-for="link in step.links" :key="link.path" :to="link.path">{{
            link.title
          }}</NuxtLink>
        </span>
      </div>
      <NuxtLink v-if="next" class="cell next" :to="next.path"
        ><small>Next →</small><strong>{{ next.name }}</strong></NuxtLink
      >
      <NuxtLink v-else class="cell next" to="/docs"
        ><small>Next →</small><strong>Read the docs</strong></NuxtLink
      >
    </nav>
  </div>
</template>

<style scoped>
.tutorial {
  --kraft: #efe4cb;
  --kraft-ink: #5a4627;
  --kraft-rule: rgb(120 88 40 / 0.11);
  --kraft-guide: rgb(120 88 40 / 0.22);
  --box-border: #b7b6a7;
  --code-rule: rgb(217 228 218 / 0.08);
  --code-string: #e0c48d;
  --tree: 188px;
  max-width: 1112px;
  margin: 0 auto;
}

.steps ol {
  display: flex;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  border-bottom: 1px solid var(--ui-border);
  overflow-x: auto;
  scrollbar-width: none;
}
.steps a {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 0 12px 12px;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  font-size: var(--text-interface);
  white-space: nowrap;
  color: var(--ui-text-dimmed);
  text-decoration: none;
  transition: color 0.15s;
}
.steps li:first-child a {
  padding-left: 0;
}
.steps a:hover {
  color: var(--ui-text);
}
.steps a.seen {
  border-bottom-color: color-mix(in srgb, var(--ui-primary) 75%, var(--ui-bg));
}
.steps a[aria-current] {
  color: var(--ui-text);
  font-weight: 500;
  border-bottom-color: var(--ui-primary);
}

.intro {
  padding-top: 48px;
}
.intro h1 {
  margin: 0;
  font: 400 44px/1.1 var(--font-serif);
  letter-spacing: -0.015em;
}
.intro h1 :deep(em) {
  font-style: italic;
  color: var(--ui-primary);
}
.lede {
  margin: 16px 0 0;
  font-size: var(--text-lead);
  line-height: 1.6;
  color: var(--ui-text-muted);
}
.lede :deep(em) {
  font-style: normal;
  color: var(--ui-text);
}
.lede :deep(code),
.say :deep(code) {
  padding: 1px 5px;
  border: 1px solid var(--ui-border);
  border-radius: 4px;
  background: var(--ui-bg-elevated);
  color: var(--ui-text);
  font-family: var(--font-mono);
  font-size: 0.875em;
  white-space: nowrap;
}

.bench {
  border: 1px solid var(--ui-border-accented);
  border-radius: var(--radius-card);
  background: var(--ui-bg-elevated);
  box-shadow:
    0 1px 0 rgb(23 32 26 / 0.02),
    0 24px 48px -36px rgb(16 24 15 / 0.45);
}
.editor {
  display: grid;
  grid-template-columns: var(--tree) minmax(0, 1fr);
  border-radius: calc(var(--radius-card) - 1px) calc(var(--radius-card) - 1px) 0 0;
  overflow: hidden;
}
.editor.alone {
  border-radius: calc(var(--radius-card) - 1px);
}

.tree {
  display: flex;
  flex-direction: column;
  background: var(--kraft);
  color: var(--kraft-ink);
  border-right: 1px solid var(--kraft-guide);
  font: var(--text-tiny)/26px var(--font-mono);
}
.tree h2 {
  margin: 0;
  height: 44px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--kraft-guide);
  font: 500 11px var(--font-mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgb(90 70 39 / 0.72);
}
.tree ul {
  margin: 0;
  padding: 8px 0 0;
  list-style: none;
}
.tree li {
  position: relative;
}
.tree .row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 26px;
  padding: 0 14px 0 calc(16px + var(--depth) * 11px);
  border: 0;
  border-bottom: 1px solid var(--kraft-rule);
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  white-space: nowrap;
}
.tree .guide {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--kraft-guide);
}
.tree .folder {
  color: rgb(90 70 39 / 0.78);
}
.tree .file {
  color: rgb(90 70 39 / 0.6);
  cursor: pointer;
  transition: background 0.12s;
}
.tree .touched .file {
  color: var(--kraft-ink);
}
.tree .file:hover {
  background: rgb(120 88 40 / 0.07);
}
.tree .file[aria-current='true'] {
  background: rgb(120 88 40 / 0.14);
  color: #2e2313;
  font-weight: 500;
}
.dot {
  width: 7px;
  height: 7px;
  margin-left: auto;
  border-radius: 50%;
  flex: none;
}
.dot.new {
  background: var(--ui-primary);
}
.dot.changed {
  background: var(--saffron);
}
.dot.moved {
  background: var(--slate);
}
.legend {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 16px 16px 14px;
  font-size: 11px;
  line-height: 1;
  color: rgb(90 70 39 / 0.72);
}
.legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.legend .dot {
  margin: 0;
}

.code {
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--code);
  color: var(--code-soft);
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 44px;
  padding: 0 8px 0 20px;
  border-bottom: 1px solid var(--code-rule);
}
.path {
  min-width: 0;
  font: var(--text-tiny) var(--font-mono);
  color: var(--code-number);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.path b {
  font-weight: 500;
  color: var(--code-soft);
}
.path i {
  font-style: normal;
  padding: 0 6px;
  opacity: 0.6;
}
.source {
  flex: 1;
  padding: 14px 0 18px;
  font: var(--text-tiny)/20px var(--font-mono);
  animation: fade 0.2s ease-out;
}
@keyframes fade {
  from {
    opacity: 0.3;
  }
}
.line {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr);
  column-gap: 14px;
  padding-right: 12px;
}
.line .no {
  text-align: right;
  color: var(--code-number);
  user-select: none;
}
.line .text {
  white-space: pre-wrap;
  padding-left: calc(var(--indent) * 1ch + 4ch);
  text-indent: -4ch;
}
.line.added {
  background: var(--code-added);
  box-shadow: inset 2px 0 var(--code-added-ink);
}
.line.added .no {
  color: var(--code-added-ink);
}
.line :deep(.kw) {
  color: var(--code-keyword);
}
.line :deep(.str) {
  color: var(--code-string);
}
.copy {
  flex: none;
  height: 24px;
  padding: 0 10px;
  border-radius: 4px;
  background: rgb(239 228 203 / 0.1);
  font: var(--text-tiny) var(--font-mono);
  color: var(--kraft);
  cursor: pointer;
}
.copy:hover {
  background: rgb(239 228 203 / 0.18);
}

.tasks {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--ui-border-accented);
}
.task {
  display: grid;
  grid-template-columns: var(--tree) minmax(0, 1fr);
  min-height: 60px;
  align-items: stretch;
  border-top: 1px solid var(--ui-border);
  cursor: pointer;
}
.task:first-child {
  border-top: 0;
}
.where {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 14px 14px 16px;
  background: var(--kraft);
  border-right: 1px solid var(--kraft-guide);
  font: var(--text-tiny) var(--font-mono);
  color: var(--kraft-ink);
  transition: background 0.15s;
}
.task:last-child .where {
  border-bottom-left-radius: calc(var(--radius-card) - 1px);
}
.where .name {
  min-width: 0;
  overflow-wrap: anywhere;
}
.task:hover .where {
  background: #e9dcbd;
}
.task.current .where {
  background: #e5d6b4;
  color: #2e2313;
  font-weight: 500;
}
.say {
  display: flex;
  align-items: center;
  margin: 0;
  padding: 14px 20px;
  font-size: var(--text-body);
  line-height: 1.55;
  color: var(--ui-text);
  transition: background 0.15s;
}
.say .do {
  margin-right: 6px;
}
.task:last-child .say {
  border-bottom-right-radius: calc(var(--radius-card) - 1px);
}
.task.current .say {
  background: var(--color-fern-50);
}
.task.done .say,
.task.done .say :deep(code) {
  color: var(--ui-text-dimmed);
}
.box {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
}
.box input {
  appearance: none;
  display: block;
  width: 18px;
  height: 18px;
  margin: 0;
  border: 1px solid var(--box-border);
  border-radius: 0;
  background: #fff;
  cursor: pointer;
}
.box input:focus {
  outline: none;
}
.box input:focus-visible {
  outline: 2px solid var(--ui-primary);
  outline-offset: 3px;
}
.box svg {
  position: absolute;
  left: -2px;
  top: -10px;
  width: 28px;
  height: 28px;
  overflow: visible;
  pointer-events: none;
}
.box path {
  fill: none;
  stroke: var(--ui-primary);
  stroke-width: 2.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
}
.box input:checked + svg path {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.42s cubic-bezier(0.6, 0, 0.3, 1);
}

.why {
  position: relative;
  display: inline-block;
  vertical-align: 1px;
}
.q {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1px solid var(--ui-border-accented);
  border-radius: 50%;
  background: var(--ui-bg-elevated);
  font: 500 11px/1 var(--font-mono);
  color: var(--ui-text-dimmed);
  cursor: help;
}
.why:hover .q,
.why.open .q,
.q:focus-visible {
  border-color: var(--ui-primary);
  color: var(--ui-primary);
  outline: none;
}
.tip {
  position: absolute;
  z-index: 20;
  top: calc(100% + 10px);
  left: -14px;
  width: min(360px, calc(100vw - 32px));
  padding: 12px 16px;
  border: 1px solid var(--ui-border-accented);
  border-radius: var(--radius-small);
  background: var(--ui-bg-elevated);
  box-shadow: 0 16px 36px -18px rgb(23 32 26 / 0.35);
  font: 400 var(--text-interface)/1.6 var(--font-sans);
  color: var(--ui-text-muted);
  cursor: text;
  user-select: text;
  display: none;
  transform: translateX(var(--shift, 0px));
}
.tip::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 100%;
  height: 12px;
}
.tip :deep(code) {
  padding: 0 4px;
  border-radius: 4px;
  background: var(--ui-bg-muted);
  color: var(--ui-text);
  font-family: var(--font-mono);
  font-size: 0.875em;
}
.why:hover .tip,
.why:focus-within .tip,
.why.open .tip {
  display: block;
  animation: rise 0.14s ease-out;
}
@keyframes rise {
  from {
    opacity: 0;
    translate: 0 -4px;
  }
}

.run {
  margin-top: 40px;
}
.run.first {
  margin-top: 32px;
}
.run > h2 {
  display: flex;
  align-items: baseline;
  margin: 0 0 12px;
  font: 400 24px/1.25 var(--font-serif);
  letter-spacing: -0.01em;
}
.rank {
  margin-right: 10px;
  font: 500 var(--text-interface) var(--font-mono);
  color: var(--ui-primary);
}
.term {
  border-radius: var(--radius-card);
  background: var(--code);
  color: var(--code-soft);
  overflow: hidden;
  box-shadow: 0 24px 48px -36px rgb(16 24 15 / 0.45);
}
.label {
  font: var(--text-tiny) var(--font-mono);
  color: var(--code-number);
}
.managers {
  display: flex;
  gap: 2px;
}
.managers button {
  padding: 1px 8px;
  border-radius: 3px;
  font: var(--text-tiny) var(--font-mono);
  color: var(--code-muted);
  cursor: pointer;
}
.managers button[aria-selected='true'] {
  background: var(--kraft);
  color: var(--kraft-ink);
}
.term pre {
  margin: 0;
  padding: 16px 20px 18px;
  font: 13px/22px var(--font-mono);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.prompt {
  color: var(--code-number);
  user-select: none;
}
.out {
  color: var(--code-muted);
}
pre .note {
  color: var(--code-muted);
  font-style: italic;
}
.notice {
  margin: 12px 0 0;
  color: var(--ui-text-muted);
}

.after {
  display: grid;
  grid-template-columns: 1fr 1.4fr 1fr;
  margin: 56px 0 32px;
  border-top: 1px solid var(--ui-border);
  border-bottom: 1px solid var(--ui-border);
}
.after.two {
  grid-template-columns: 1.4fr 1fr;
}
.cell {
  display: block;
  padding: 18px 20px 20px;
  color: var(--ui-text);
  text-decoration: none;
}
.cell + .cell {
  border-left: 1px solid var(--ui-border);
}
.cell small {
  display: block;
  font: var(--text-tiny) var(--font-mono);
  letter-spacing: 0.04em;
  color: var(--ui-text-dimmed);
}
.cell strong {
  display: block;
  margin-top: 4px;
  font: 400 20px/1.3 var(--font-serif);
}
.further .links {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  margin-top: 6px;
}
.further a {
  color: var(--ui-text);
  text-decoration: none;
  border-bottom: 1px dotted var(--ui-text-dimmed);
}
.further a:hover {
  color: var(--ui-primary);
  border-bottom-color: var(--ui-primary);
}
.next {
  text-align: right;
}
.next strong {
  font-style: italic;
  color: var(--ui-primary);
}
a.cell:hover strong {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}

@media (max-width: 720px) {
  .intro {
    padding-top: 32px;
  }
  .intro h1 {
    font-size: 34px;
  }
  .lede {
    font-size: var(--text-body);
  }
  .editor {
    grid-template-columns: minmax(0, 1fr);
  }
  .tree {
    display: block;
    border-right: 0;
    border-bottom: 1px solid var(--kraft-guide);
  }
  .tree h2 {
    height: 36px;
    border-bottom: 0;
  }
  .tree ul {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 0 8px 8px;
  }
  .tree li:not(.touched) {
    display: none;
  }
  .tree .guide,
  .legend {
    display: none;
  }
  .tree .row {
    width: auto;
    padding: 0 10px;
    border-bottom: 0;
    border-radius: 4px;
  }
  .tree .dot {
    margin-left: 6px;
  }
  .path .dir {
    display: none;
  }
  .source {
    overflow-x: auto;
    min-height: 0 !important;
  }
  .source .lines {
    display: inline-block;
    min-width: 100%;
  }
  .line {
    grid-template-columns: 28px auto;
    column-gap: 12px;
  }
  .line .text {
    white-space: pre;
    padding-left: calc(var(--indent) * 1ch);
    text-indent: 0;
  }
  .task {
    grid-template-columns: minmax(0, 1fr);
  }
  .where {
    padding: 10px 16px;
    border-right: 0;
    border-radius: 0 !important;
  }
  .say {
    padding: 12px 16px;
  }
  .after,
  .after.two {
    grid-template-columns: 1fr 1fr;
  }
  .after .further {
    grid-column: 1 / -1;
    order: 3;
    border-left: 0;
    border-top: 1px solid var(--ui-border);
  }
  .term pre {
    white-space: pre;
    overflow-x: auto;
    overflow-wrap: normal;
  }
}
</style>
