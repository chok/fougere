'use client';

import { Box, Card, CardContent, Chip, Skeleton, Typography, type Theme } from '@mui/material';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Title, useTranslate } from 'react-admin';
import { CALL_ENDPOINT, fetcher as browserFetcher, type Fetcher } from '@fougere/app/client';
import { type Edge } from '@fougere/core';
import type { AdminTopology } from './frond/AdminTopology.js';
import { ErrorCode } from '@fougere/core/contract';
import { fetchTopology, figureOf, isOpaque, layoutOf, nodesOf } from './Drawing.js';
import { type TopologyNode } from './TopologyNode.js';

type State =
  | { status: 'loading' }
  | { status: 'served'; report: AdminTopology }
  | { status: 'unobserved' }
  | { status: 'refused' }
  | { status: 'failed'; error: unknown };

function useLabels() {
  const translate = useTranslate();

  return (key: string, fallback: string, options?: Record<string, unknown>) =>
    translate(`fougere.admin.${key}`, { _: fallback, ...options });
}

const Row = ({ children }: { children: React.ReactNode }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>{children}</Box>
);

function EdgeLine({ edge, direction }: { edge: Edge; direction: 'out' | 'in' }): ReactElement {
  const label = useLabels();

  return (
    <Row>
      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
        {direction === 'out' ? `→ ${edge.to}` : `← ${edge.from}`}
      </Typography>
      <Typography variant="caption" color="text.secondary">{edge.count}</Typography>
      {edge.errors > 0 && (
        <Chip
          size="small"
          color="error"
          label={label('topology.refused', `${edge.errors} refused`, { smart_count: edge.errors })}
        />
      )}
    </Row>
  );
}

function paint(paths: { fill?: string; stroke?: string }) {
  const read = (theme: Theme, path: string) =>
    path.split('.').reduce<unknown>((held, key) => (held as Record<string, unknown>)?.[key], theme.palette) as string;

  return (theme: Theme) => ({
    ...(paths.fill ? { fill: read(theme, paths.fill) } : {}),
    ...(paths.stroke ? { stroke: read(theme, paths.stroke) } : {}),
  });
}

function toneOf(node: TopologyNode): 'primary' | 'grey' | 'warning' {
  if (node.silent) return 'warning';

  return node.placement === 'local' ? 'primary' : 'grey';
}

function Graph({ nodes, selected, onSelect }: {
  nodes: readonly TopologyNode[];
  selected: string | undefined;
  onSelect: (frond: string) => void;
}): ReactElement {
  const label = useLabels();
  const drawing = useMemo(() => layoutOf(nodes), [nodes]);
  const per = (value: number, of: number) => `${(value / of) * 100}%`;

  return (
    <Card variant="outlined">
      <Box sx={{ position: 'relative', bgcolor: 'action.hover', aspectRatio: `${drawing.width} / ${drawing.height}` }}>
        <Box
          component="svg"
          viewBox={`0 0 ${drawing.width} ${drawing.height}`}
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        >
          <defs>
            <marker id="fougere-arrow" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <Box component="path" d="M 0 0 L 8 4 L 0 8 z" sx={paint({ fill: 'text.disabled' })} />
            </marker>
          </defs>

          {drawing.edges.map((edge) => (
            <Box
              component="path"
              key={`${edge.from}-${edge.to}`}
              d={edge.path}
              fill="none"
              strokeLinecap="round"
              strokeWidth={edge.weight === undefined ? 1.5 : 1.5 + edge.weight * 3}
              strokeDasharray={edge.weight === undefined ? '2 5' : undefined}
              markerEnd="url(#fougere-arrow)"
              sx={[paint({ stroke: 'text.disabled' }), { strokeOpacity: 0.5 }]}
            />
          ))}
        </Box>

        {drawing.edges.map((edge) => edge.at && (
          <Box
            key={`figure-${edge.from}-${edge.to}`}
            sx={{
              position: 'absolute',
              left: per(edge.at.x, drawing.width),
              top: per(edge.at.y, drawing.height),
              transform: 'translate(-50%, -50%)',
              px: 0.75,
              borderRadius: 1,
              border: 1,
              borderColor: 'divider',
              bgcolor: 'background.paper',
              fontFamily: 'monospace',
              fontSize: 11,
              fontWeight: 600,
              lineHeight: '17px',
              whiteSpace: 'nowrap',
              color: edge.errors > 0 ? 'error.main' : 'text.secondary',
            }}
          >
            {edge.count === undefined ? label('topology.noTraffic', 'no traffic') : figureOf(edge)}
          </Box>
        ))}

        {drawing.nodes.map(({ node, x, y, width, height }) => {
          const tone = toneOf(node);

          return (
            <Box
              key={node.frond}
              onClick={() => onSelect(node.frond)}
              sx={{
                position: 'absolute',
                left: per(x, drawing.width),
                top: per(y, drawing.height),
                width: per(width, drawing.width),
                height: per(height, drawing.height),
                transform: 'translate(-50%, -50%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 0.25,
                overflow: 'hidden',
                px: 1.25,
                borderRadius: 1.5,
                border: node.frond === selected ? 2 : 1.4,
                borderStyle: node.silent ? 'dashed' : 'solid',
                borderColor: tone === 'grey' ? 'divider' : `${tone}.main`,
                bgcolor: 'background.paper',
                cursor: 'pointer',
              }}
            >
              <Box sx={{ fontFamily: 'monospace', fontSize: 13.5, fontWeight: 600 }}>{node.frond}</Box>
              <Row>
                {/* A remote's two zeroes are not a measurement: its shape is published by the
                    process that owns it, so the card says WHERE it is instead of counting. */}
                {!node.silent && (
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5 }}>
                    {isOpaque(node)
                      ? label('topology.elsewhere', 'elsewhere')
                      : `${node.entities} · ${node.facades}`}
                  </Typography>
                )}
                {tone !== 'grey' && (
                  <Chip
                    size="small"
                    color={tone}
                    variant="outlined"
                    sx={{ height: 16, '& .MuiChip-label': { px: 0.75, fontSize: 9.5, letterSpacing: '0.05em' } }}
                    label={node.silent ? label('topology.unheard', 'unheard') : label('topology.here', 'here')}
                  />
                )}
              </Row>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ px: 2, py: 1.25 }}>
        <Typography variant="caption" color="text.secondary">
          {label('topology.legend', 'Thickness is volume. A broken line is declared and never travelled. Click a frond for what it holds.')}
        </Typography>
      </Box>
    </Card>
  );
}

function FrondCard({ node }: { node: TopologyNode }): ReactElement {
  const label = useLabels();
  const here = node.placement === 'local';

  return (
    <Card variant="outlined">
      <CardContent sx={{ display: 'grid', gap: 1 }}>
        <Row>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>{node.frond}</Typography>
          <Chip
            size="small"
            color={node.silent ? 'warning' : here ? 'primary' : 'default'}
            label={node.silent
              ? label('topology.unheard', 'declared, unheard')
              : here ? label('topology.here', 'here') : label('topology.elsewhere', 'elsewhere')}
          />
        </Row>
        {/*
          A remote publishes its own shape under its own service name, so this panel can say
          the frond is reachable and cannot say what it holds. Naming that beats drawing an
          empty frond, which reads as a frond with nothing in it.
        */}
        <Typography variant="body2" color="text.secondary">
          {node.silent
            ? label('topology.silent', `Declared at ${node.at ?? 'no address'} — nothing has answered from it.`, { at: node.at ?? '' })
            : isOpaque(node)
              ? label('topology.opaque', 'Its shape is published by the process that owns it.')
              : `${label('topology.entities', `${node.entities} entities`, { smart_count: node.entities })}`
                + ` · ${label('topology.facades', `${node.facades} facades`, { smart_count: node.facades })}`}
        </Typography>
        {node.calls.map((edge) => <EdgeLine key={`out-${edge.to}`} edge={edge} direction="out" />)}
        {node.calledBy.map((edge) => <EdgeLine key={`in-${edge.from}`} edge={edge} direction="in" />)}
      </CardContent>
    </Card>
  );
}

export interface FougereTopologyProps {
  endpoint?: string;
  fetcher?: Fetcher;
}

export function FougereTopology({ endpoint = CALL_ENDPOINT, fetcher = browserFetcher }: FougereTopologyProps = {}): ReactElement {
  const label = useLabels();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [selected, setSelected] = useState<string>();

  useEffect(() => {
    let live = true;
    fetchTopology(endpoint, fetcher)
      .then((report) => { if (live) setState(report ? { status: 'served', report } : { status: 'unobserved' }); })
      .catch((error: unknown) => {
        if (!live) return;
        setState((error as { code?: unknown })?.code === ErrorCode.FORBIDDEN ? { status: 'refused' } : { status: 'failed', error });
      });

    return () => { live = false; };
  }, [endpoint, fetcher]);

  const title = <Title title={label('topology.title', 'Topology')} />;

  if (state.status === 'loading') {
    return <Box sx={{ p: 3 }}>{title}<Skeleton height={120} /><Skeleton height={120} /></Box>;
  }

  if (state.status === 'unobserved') {
    return (
      <Box sx={{ p: 3, maxWidth: 620 }}>
        {title}
        <Card>
          <CardContent sx={{ display: 'grid', gap: 1.5 }}>
            <Typography variant="h6">{label('topology.unobservedTitle', 'This app runs no admin frond')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {label(
                'topology.unobservedBody',
                'The shape of a system is read on the server, by the admin frond, once it knows who may read it. Extend it, and say who that is with a class extending AdminAccess.',
              )}
            </Typography>
            <Typography component="pre" variant="caption" sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'action.hover', overflowX: 'auto' }}>
              {"fronds: {\n  '@fougere/admin/frond': {},\n  admin: { extends: '@fougere/admin/frond' },\n}"}
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (state.status === 'refused') {
    return (
      <Box sx={{ p: 3, maxWidth: 620 }}>
        {title}
        <Card>
          <CardContent sx={{ display: 'grid', gap: 1.5 }}>
            <Typography variant="h6">{label('topology.refusedTitle', 'Administrators only')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {label(
                'topology.refusedBody',
                "The topology maps the system, and the admin frond's access let this caller no further.",
              )}
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (state.status === 'failed') {
    return (
      <Box sx={{ p: 3, maxWidth: 620 }}>
        {title}
        <Card>
          <CardContent sx={{ display: 'grid', gap: 1.5 }}>
            <Typography variant="h6">{label('topology.failedTitle', 'The app did not answer')}</Typography>
            <Typography component="pre" variant="caption" sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'action.hover', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {(state.error as Error)?.message ?? String(state.error)}
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  const nodes = nodesOf(state.report);
  const unheard = nodes.filter((node) => node.silent).length;
  const elsewhere = nodes.filter((node) => node.placement === 'remote' && !node.silent).length;
  const shown = nodes.find((node) => node.frond === selected) ?? nodes[0];
  const travelled = new Set(state.report.edges.map((edge) => `${edge.from} ${edge.to}`));
  const quiet = state.report.declared.edges.filter((edge) => !travelled.has(`${edge.from} ${edge.to}`)).length;

  return (
    <Box sx={{ p: 3, display: 'grid', gap: 2 }}>
      {title}
      {!state.report.counted && (
        <Typography variant="body2" color="text.secondary">
          {label('topology.uncounted', 'Where each frond runs, as the config declares it. Install @fougere/observability to see the calls between them.')}
        </Typography>
      )}
      <Row>
        <Typography variant="body2" color="text.secondary">
          {label('topology.here_count', `${nodes.length - elsewhere - unheard} here`, { smart_count: nodes.length - elsewhere - unheard })}
          {' · '}
          {label('topology.elsewhere_count', `${elsewhere} elsewhere`, { smart_count: elsewhere })}
          {unheard > 0 && <>
            {' · '}
            {label('topology.unheard_count', `${unheard} unheard`, { smart_count: unheard })}
          </>}
          {' · '}
          {label('topology.paths', `${state.report.edges.length} observed call paths`, { smart_count: state.report.edges.length })}
          {/* The two anomalies, counted where a reader looks first — not left to be found in the drawing. */}
          {quiet > 0 && <>
            {' · '}
            {label('topology.quiet_count', `${quiet} link without traffic`, { smart_count: quiet })}
          </>}
        </Typography>
        {/* Saturation: the one signal a static shape cannot carry. */}
        {state.report.active > 0 && (
          <Chip
            size="small"
            color="primary"
            label={label('topology.inFlight', `${state.report.active} in flight`, { smart_count: state.report.active })}
          />
        )}
      </Row>
      <Graph nodes={nodes} selected={shown?.frond} onSelect={setSelected} />
      {shown && <Box sx={{ maxWidth: 520 }}><FrondCard node={shown} /></Box>}
      {/*
        An edge is only knowable on the side that made the call, so a process with no
        outgoing call has none — that is ordinary, not a gap in the reading.
      */}
      {state.report.edges.length === 0 && (
        <Typography variant="caption" color="text.secondary">
          {label('topology.noEdges', 'No call between fronds observed yet — an edge appears the first time one calls another.')}
        </Typography>
      )}
    </Box>
  );
}
