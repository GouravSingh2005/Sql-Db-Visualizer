import React, { useState } from "react";
import SchemaInput from "./components/SchemaInput";
import Visualizer from "./components/Visualizer";

export default function App() {
  const [schemaJson, setSchemaJson] = useState(null);
  const [leftWidth, setLeftWidth] = useState(40); // in percentage
  const [isResizing, setIsResizing] = useState(false);

  const startResizing = () => setIsResizing(true);
  const stopResizing = () => setIsResizing(false);

  const handleResize = (e) => {
    if (!isResizing) return;
    const newWidth = (e.clientX / window.innerWidth) * 100;
    if (newWidth > 20 && newWidth < 80) setLeftWidth(newWidth);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
        fontFamily: "Inter, sans-serif",
        background: "#f8fafc",
      }}
      onMouseMove={handleResize}
      onMouseUp={stopResizing}
    >
      <header
        style={{
          padding: "16px 24px",
          background: "#1e293b",
          color: "white",
          fontSize: 22,
          fontWeight: "600",
          boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        }}
      >
        DB Schema Visualizer
      </header>

      <div
        style={{
          display: "flex",
          flex: 1,
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          style={{
            flexBasis: `${leftWidth}%`,
            padding: 20,
            borderRight: "2px solid #e2e8f0",
            background: "#ffffff",
            overflowY: "auto",
            transition: "flex-basis 0.2s ease",
          }}
        >
          <SchemaInput onParsed={(json) => setSchemaJson(json)} />
        </div>

        <div
          onMouseDown={startResizing}
          style={{
            width: 6,
            cursor: "col-resize",
            background: "#3b82f6",
            transition: "background 0.2s",
          }}
          title="Drag to resize"
        ></div>

        <div
          style={{
            flex: 1,
            background: "#f1f5f9",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            overflow: "hidden",
            transition: "flex 0.2s ease",
          }}
        >
          <Visualizer schema={schemaJson} />
        </div>
      </div>

      <footer
        style={{
          background: "#1e293b",
          color: "#cbd5e1",
          textAlign: "center",
          padding: "12px 0",
          fontSize: 14,
          borderTop: "1px solid #334155",
          boxShadow: "0 -1px 4px rgba(0,0,0,0.1)",
          letterSpacing: "0.3px",
        }}
      >
        Made by{" "}
        <span style={{ color: "#60a5fa", fontWeight: 600 }}>Gourav Rajput</span>{" "}
        — SQL Visualizer 
      </footer>
    </div>
  );
}
