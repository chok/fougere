---
'@fougere/core': patch
'@fougere/calls': patch
'@fougere/cli': patch
'@fougere/defaults': patch
'@fougere/observability': patch
---

- Breaking: `TopologyDeclaration.read(app)` replaces `declaredTopologyOf`, `new SourceTables(fronds).view()` replaces `sourceViewOf`, `new RelationGraph(entities)` replaces `relationGraph`, and `LineData.text` replaces `argumentText`. `valuing` is no longer exported: every boot reads its values itself.
