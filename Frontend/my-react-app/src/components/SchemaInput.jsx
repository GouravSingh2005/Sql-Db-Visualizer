import React, { useState } from "react";
import axios from "axios";

export default function SchemaInput({ onParsed }) {
  const [sql, setSql] = useState(sampleSql);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function parse() {
    setError(null);

    if (!sql.trim()) {
      setError(" Please enter a SQL DDL statement before parsing.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post("http://localhost:4000/api/parse-sql", { sql });
      console.log(" Backend Response:", res.data);

      if (res.data?.success && res.data?.schema) {
        const cleanSchema = res.data.schema?.schema || res.data.schema;
        onParsed(cleanSchema);
      } else {
        setError(res.data?.error || "Could not parse SQL.");
      }
    } catch (err) {
      console.error(" Parse Error:", err);
      setError(err?.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ width: "100%" }}>
      <h2 style={{ color: "#1e293b", marginBottom: 8 }}>Paste SQL DDL 👇</h2>
      <textarea
        value={sql}
        onChange={(e) => setSql(e.target.value)}
        rows={18}
        spellCheck="false"
        style={{
          width: "100%",
          fontFamily: "monospace",
          fontSize: 14,
          padding: 10,
          border: "1px solid #cbd5e1",
          borderRadius: 6,
          background: "#f9fafb",
          color: "#111827",
          resize: "vertical",
        }}
      />
      <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10 }}>
        <button
          onClick={parse}
          disabled={loading}
          style={{
            background: loading ? "#93c5fd" : "#2563eb",
            color: "white",
            padding: "8px 16px",
            borderRadius: 6,
            border: "none",
            cursor: "pointer",
            fontWeight: 500,
          }}
        >
          {loading ? "Parsing..." : "Parse & Visualize"}
        </button>

        <button
          onClick={() => setSql(sampleJoinSql)}
          style={{
            background: "#0f172a",
            color: "white",
            padding: "8px 16px",
            borderRadius: 6,
            border: "none",
            cursor: "pointer",
          }}
        >
          Load Join Example
        </button>
      </div>

      {error && (
        <div style={{ color: "#dc2626", marginTop: 10, fontSize: 14 }}>
          {error}
        </div>
      )}
    </div>
  );
}

const sampleSql = `CREATE TABLE classes (
  id INT PRIMARY KEY,
  class_name VARCHAR(50)
);

CREATE TABLE students (
  id INT PRIMARY KEY,
  name VARCHAR(50),
  class_id INT,
  FOREIGN KEY (class_id) REFERENCES classes(id)
);`;

const sampleJoinSql = `CREATE TABLE departments (
  dept_id INT PRIMARY KEY,
  dept_name VARCHAR(50)
);

CREATE TABLE employees (
  emp_id INT PRIMARY KEY,
  emp_name VARCHAR(50),
  dept_id INT,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

CREATE TABLE salaries (
  sal_id INT PRIMARY KEY,
  emp_id INT,
  amount DECIMAL(10,2),
  FOREIGN KEY (emp_id) REFERENCES employees(emp_id)
);

SELECT e.emp_name, d.dept_name, s.amount
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
JOIN salaries s ON e.emp_id = s.emp_id;`;
