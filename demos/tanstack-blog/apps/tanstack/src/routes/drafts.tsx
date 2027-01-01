import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useCommand } from '@fougere/react';
import { post } from '@fronds/facade';

/**
 * The couple. Nothing wires the read to the write: both designate the same entity,
 * so a successful publish revalidates this list on its own.
 *
 * This component is character-for-character what `demos/next-blog` renders on the
 * same route, minus the framework's own route declaration.
 */
export const Route = createFileRoute('/drafts')({ component: Drafts });

function Drafts() {
  const { items, loading, error, refresh } = useQuery(post, 'listDrafts');
  const publish = useCommand(post, 'publish');

  return (
    <main>
      <h1>Drafts</h1>
      {loading && <p>Loading…</p>}
      {error && <p style={{ color: '#b00' }}>{error.message}</p>}
      {!loading && items.length === 0 && <p>No drafts left — everything is published.</p>}

      {items.map((post) => (
        <article
          key={post.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            borderBottom: '1px solid #f0f0f0',
            padding: '0.75rem 0',
          }}
        >
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.05rem', margin: 0 }}>{post.title}</h2>
            <small style={{ color: '#999' }}>{post.status}</small>
          </div>
          <button
            type="button"
            disabled={publish.loading}
            onClick={() => publish.execute({ params: { id: post.id } })}
          >
            Publish
          </button>
        </article>
      ))}

      {publish.error && <p style={{ color: '#b00' }}>{publish.error.message}</p>}
      <button type="button" onClick={() => void refresh()} style={{ marginTop: '1rem' }}>
        Refresh
      </button>
    </main>
  );
}
