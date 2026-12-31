import { describe, it, expect } from 'vitest';
import { Graph } from '../src/index.js';

const relations = () => new Graph()
  .add('tag')
  .connect('comment', 'post', 'postId')
  .connect('comment', 'user', 'authorId')
  .connect('category', 'category', 'parentId');

/** The arrows whose target is not placed before their source, a loop left out. */
const misplaced = (graph: Graph) => {
  const order = graph.order();

  return order.flatMap((name) => graph.edgesFrom(name))
    .filter(({ from, to }) => from !== to && order.indexOf(to) > order.indexOf(from));
};

describe('Graph', () => {
  it('keeps a node with no edge', () => {
    expect(relations().nodes).toEqual(['tag', 'comment', 'post', 'user', 'category']);
  });

  it('has the nodes it was given, alone or by an edge', () => {
    const graph = relations();

    expect(graph.has('tag')).toBe(true);
    expect(graph.has('post')).toBe(true);
    expect(graph.has('nawak')).toBe(false);
  });

  it('reads an edge from both of its ends', () => {
    const graph = relations();

    expect(graph.edgesFrom('comment').map((edge) => edge.to)).toEqual(['post', 'user']);
    expect(graph.edgesTo('post')).toEqual([{ from: 'comment', to: 'post', label: 'postId' }]);
  });

  it('keeps two labels between the same nodes, and the same edge once', () => {
    const graph = new Graph()
      .connect('comment', 'user', 'authorId')
      .connect('comment', 'user', 'approverId')
      .connect('comment', 'user', 'authorId');

    expect(graph.edgesFrom('comment').map((edge) => edge.label)).toEqual(['authorId', 'approverId']);
    expect(graph.edgesTo('user')).toHaveLength(2);
  });

  it('answers nothing for a node it does not hold', () => {
    const graph = relations();

    expect(graph.edgesFrom('nawak')).toEqual([]);
    expect(graph.edgesTo('nawak')).toEqual([]);
    expect(graph.deepTargets('nawak')).toEqual([]);
    expect(graph.deepSources('nawak')).toEqual([]);
  });

  describe('order', () => {
    it('places a node after what it points to', () => {
      expect(relations().order().sort()).toEqual(['category', 'comment', 'post', 'tag', 'user']);
      expect(misplaced(relations())).toEqual([]);
    });

    it('is right whatever the order the nodes are added in', () => {
      for (const names of [['comment', 'post', 'user'], ['user', 'post', 'comment'], ['post', 'comment', 'user']]) {
        const graph = new Graph();
        for (const name of names) graph.add(name);

        expect(graph.connect('comment', 'post', 'postId').connect('post', 'user', 'authorId').order()).toEqual(['user', 'post', 'comment']);
      }
    });

    it('places a node only once all it points to are placed', () => {
      const graph = new Graph().connect('a', 'b', 'bId').connect('a', 'd', 'dId').connect('d', 'c', 'cId');

      const order = graph.order();

      expect(order).toHaveLength(4);
      expect(order.at(-1)).toBe('a');
      expect(order.indexOf('c')).toBeLessThan(order.indexOf('d'));
    });

    it('is not held back by a loop', () => {
      const graph = new Graph().connect('category', 'category', 'parentId').connect('post', 'category', 'categoryId');

      expect(graph.order()).toEqual(['category', 'post']);
    });

    it('orders a graph of many nodes with nothing between them', () => {
      const graph = new Graph<number, string>();
      for (let node = 0; node < 200_000; node++) graph.add(node);

      expect(graph.order()).toHaveLength(200_000);
    });

    it('places what points to a cycle after its nodes', () => {
      const graph = new Graph()
        .connect('c', 'a', 'aId')
        .connect('a', 'b', 'bId')
        .connect('b', 'a', 'aId')
        .add('d');

      const order = graph.order();

      expect(order.indexOf('c')).toBeGreaterThan(order.indexOf('a'));
      expect(misplaced(graph)).toHaveLength(1);
    });
  });

  describe('cycles', () => {
    it('finds none in a graph that has none', () => {
      expect(new Graph().connect('a', 'b', 'x').connect('b', 'c', 'x').connect('a', 'c', 'x').cycles()).toEqual([]);
    });

    it('closes the path it found', () => {
      expect(new Graph().connect('a', 'b', 'x').connect('b', 'c', 'x').connect('c', 'a', 'x').cycles())
        .toEqual([['c', 'a', 'b', 'c']]);
    });

    it('counts a loop', () => {
      expect(relations().cycles()).toEqual([['category', 'category']]);
    });

    it('names each cycle', () => {
      const graph = new Graph()
        .connect('x', 'y', 'e')
        .connect('y', 'x', 'e')
        .connect('a', 'b', 'e')
        .connect('b', 'a', 'e')
        .connect('y', 'a', 'e');

      expect(graph.cycles().map((cycle) => [...new Set(cycle)].sort())).toEqual(expect.arrayContaining([['a', 'b'], ['x', 'y']]));
      expect(graph.cycles()).toHaveLength(2);
    });

    it('walks a long chain without exhausting the stack', () => {
      const graph = new Graph<number, string>();
      for (let node = 0; node < 100_000; node++) graph.connect(node, node + 1, 'next');
      graph.connect(100_000, 0, 'back');

      expect(graph.cycles()[0]).toHaveLength(100_002);
    });
  });

  describe('components', () => {
    it('joins nodes whichever way their edges point', () => {
      expect(relations().components()).toEqual([['tag'], ['comment', 'post', 'user'], ['category']]);
    });

    it('reaches what points at a node, after what it points to', () => {
      const graph = new Graph()
        .add('post')
        .connect('comment', 'post', 'postId')
        .connect('post', 'user', 'authorId');

      expect(graph.components()).toEqual([['post', 'user', 'comment']]);
    });
  });

  describe('deepTargets and deepSources', () => {
    it('follows the edges forward, or back', () => {
      const graph = relations();

      expect(graph.deepTargets('comment')).toEqual(['post', 'user']);
      expect(graph.deepSources('post')).toEqual(['comment']);
    });

    it('stops on a cycle', () => {
      const graph = new Graph()
        .connect('draft', 'review', 'submit')
        .connect('review', 'draft', 'reject')
        .connect('review', 'published', 'approve');

      expect(graph.deepTargets('draft')).toEqual(['review', 'published']);
      expect(graph.deepSources('draft')).toEqual(['review']);
    });
  });

  it('orders a long chain where every node points to itself', () => {
    const graph = new Graph<number>();
    for (let node = 0; node < 100_000; node++) graph.connect(node, node, 'self');
    for (let node = 1; node < 100_000; node++) graph.connect(node - 1, node, 'next');

    expect(graph.order()).toHaveLength(100_000);
    expect(graph.cycles()).toHaveLength(100_000);
  });

  it('orders without reading the loops, however they overlap', () => {
    const graph = new Graph<number>();
    const size = 20_000;
    for (let node = size - 1; node >= 0; node--) graph.add(node);
    for (let node = size - 1; node >= 0; node--) graph.connect(size - 1, node, 'back');
    for (let node = 1; node < size; node++) graph.connect(node - 1, node, 'next');
    const start = performance.now();

    expect(graph.order()).toHaveLength(size);
    expect(performance.now() - start).toBeLessThan(1_000);
  });
});

describe('a node that is not equal to itself', () => {
  it('is in a loop like another', () => {
    expect(new Graph<number>().connect(Number.NaN, Number.NaN, 'self').cycles()).toEqual([[Number.NaN, Number.NaN]]);
  });
});
