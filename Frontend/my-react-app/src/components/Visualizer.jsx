import React, { useMemo, useCallback, useEffect } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from "reactflow";
import "reactflow/dist/style.css";

const nodeTypes = {};
const edgeTypes = {};

function makeTableLabel(table) {
  return (
    <div style={{ fontSize: 18, color: "#60A5FA" }}>
      <strong style={{ fontSize: 22, color: "#93C5FD" }}>
        {table.tableName}
      </strong>
      <div
        style={{
          marginTop: 12,
          borderTop: "1px solid #2563EB",
          paddingTop: 10,
        }}
      >
        {(table.columns || []).map((c) => (
          <div
            key={c.name}
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 16,
              marginBottom: 6,
            }}
          >
            <span>{c.name}</span>
            <small style={{ color: "#BFDBFE" }}>{c.primary ? "PK" : ""}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function makeNodesAndEdges(schema) {
  if (!schema || !schema.tables || Object.keys(schema.tables).length === 0)
    return { nodes: [], edges: [] };

  const tables = Object.values(schema.tables);
  const nodes = [];
  const edges = [];

  tables.forEach((t, i) => {
    nodes.push({
      id: t.tableName,
      position: { x: (i % 3) * 450, y: Math.floor(i / 3) * 350 },
      data: { label: makeTableLabel(t) },
      draggable: true,
      style: {
        width: 450,
        background: "#0F172A",
        borderRadius: 16,
        padding: 20,
        boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
        border: "2px solid #3B82F6",
        cursor: "pointer",
        transition: "all 0.3s ease",
      },
    });
  });

  const tableNames = tables.map((t) => t.tableName);

  tables.forEach((t) => {
    (t.foreignKeys || []).forEach((fk, idx) => {
      const targetTable = fk.references?.table;
      if (!targetTable || !tableNames.includes(targetTable)) return;

      const sourceCols = fk.columns?.join(", ") || "";
      const targetCols = fk.references?.columns?.join(", ") || "";

      edges.push({
        id: `fk-${t.tableName}-${idx}`,
        source: t.tableName,
        target: targetTable,
        animated: true,
        label: `FK: ${sourceCols} → ${targetTable}.${targetCols}`,
        labelStyle: { fontSize: 14, fill: "#1E40AF", fontWeight: 600 },
        style: { stroke: "#3B82F6", strokeWidth: 3 },
        markerEnd: { type: "arrowclosed", color: "#3B82F6" },
      });
    });
  });

  (schema.joins || []).forEach((j, idx) => {
    if (!j.left || !j.right) return;
    if (!tableNames.includes(j.left) || !tableNames.includes(j.right)) return;

    edges.push({
      id: `join-${idx}`,
      source: j.left,
      target: j.right,
      animated: true,
      label: `JOIN: ${j.leftColumn} → ${j.right}.${j.rightColumn}`,
      labelStyle: { fontSize: 14, fill: "#1E40AF", fontWeight: 600 },
      style: { stroke: "#3B82F6", strokeWidth: 3, strokeDasharray: "6 3" },
      markerEnd: { type: "arrowclosed", color: "#3B82F6" },
    });
  });

  return { nodes, edges };
}

export default function Visualizer({ schema }) {
  const realSchema = useMemo(() => {
    if (schema?.tables && schema?.joins) return schema;
    if (schema?.schema?.tables && schema?.schema?.joins) return schema.schema;
    if (schema?.data?.schema?.tables && schema?.data?.schema?.joins)
      return schema.data.schema;
    return { tables: {}, joins: [] };
  }, [schema]);

  const { nodes: builtNodes, edges: builtEdges } = useMemo(
    () => makeNodesAndEdges(realSchema),
    [realSchema]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(builtNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(builtEdges);

  useEffect(() => {
    setNodes(builtNodes);
    setEdges(builtEdges);
  }, [builtNodes, builtEdges, setNodes, setEdges]);

  useEffect(() => {
    setTimeout(() => window.dispatchEvent(new Event("resize")), 300);
  }, []);

  const handleNodeDragStop = useCallback(
    (_, node) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === node.id ? { ...n, position: node.position } : n
        )
      );
    },
    [setNodes]
  );

  return (
    <div
      style={{
        width: "100%",
        height: "92vh",
        background: "#E5E7EB",
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={handleNodeDragStop}
        fitView
        fitViewOptions={{ padding: 0.3 }}
      >
        <MiniMap
          nodeColor={() => "#3B82F6"}
          maskColor="#1E3A8A55"
          nodeStrokeWidth={2}
        />
        <Controls />
        <Background gap={14} color="#9CA3AF" />
      </ReactFlow>
    </div>
  );
}
