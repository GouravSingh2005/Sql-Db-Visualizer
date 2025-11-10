import pkg from "node-sql-parser";
const { Parser } = pkg;


function getIdentifierName(node) {
  if (!node) return undefined;
  if (typeof node === "string") return node;
  if (node.column) return node.column;
  if (node.table && typeof node.table === "string") return node.table;
  if (node.value && typeof node.value === "string") return node.value;
  if (node.table && node.table.table) return node.table.table;
  if (node.name) return node.name;
  return undefined;
}

function extractColumnRef(ref) {
  if (!ref) return undefined;
  if (typeof ref === "string") return ref;
  if (ref.column) return ref.column;
  if (ref.value) return ref.value;
  return undefined;
}

function ensureTable(tables, name) {
  if (!name) return null;
  if (!tables[name])
    tables[name] = {
      tableName: name,
      columns: [],
      foreignKeys: [],
    };
  return tables[name];
}


export function parseSqlDDL(sqlString) {
  try {
    const parser = new Parser();

    const ast = parser.astify(sqlString, {
      database: "MySQL",
      parseMultiple: true,
    });

    const statements = Array.isArray(ast) ? ast : [ast];
    const tables = {};
    const joins = [];

    for (const stmt of statements) {
   
      if (stmt.type === "create") {
        const tableName = Array.isArray(stmt.table)
          ? getIdentifierName(stmt.table[0])
          : getIdentifierName(stmt.table);
        if (!tableName) continue;

        const tableObj = ensureTable(tables, tableName);

        for (const def of stmt.create_definitions || []) {
          // 🟩 Columns
          if (def.resource === "column") {
            let dtype = def.definition?.dataType;
            if (typeof dtype !== "string") {
              if (dtype?.type)
                dtype =
                  dtype.type +
                  (dtype.length ? "(" + dtype.length.join(",") + ")" : "");
              else dtype = "UNKNOWN";
            }

            const colName = getIdentifierName(def.column);
            const primaryFlag = !!def.definition?.primaryKey;

            tableObj.columns.push({
              name: colName,
              type: dtype,
              primary: primaryFlag,
            });
          }

        
          if (def.resource === "constraint") {
            const ctype = (def.constraint_type || "").toLowerCase();

            if (ctype === "primary key") {
              const pkCols = (def.definition || []).map(extractColumnRef);
              pkCols.forEach((pk) => {
                const colObj = tableObj.columns.find((c) => c.name === pk);
                if (colObj) colObj.primary = true;
              });
            }

            
            if (ctype === "foreign key") {
              const fkCols = (def.definition || []).map(extractColumnRef);

            
              const ref =
                def.reference ||
                def.on ||
                def.reference_definition ||
                def.reference_definition_expr ||
                {};

              const refTable =
                getIdentifierName(ref.table) ||
                getIdentifierName(ref.expr?.table) ||
                ref.table?.table ||
                ref.expr?.table?.table ||
                (Array.isArray(ref.table)
                  ? getIdentifierName(ref.table[0])
                  : null);

              const refCols = Array.isArray(ref.definition)
                ? ref.definition.map(extractColumnRef)
                : ref.definition
                ? [extractColumnRef(ref.definition)]
                : ref.definition_expr
                ? [extractColumnRef(ref.definition_expr)]
                : [];

              if (refTable && fkCols.length) {
                tableObj.foreignKeys.push({
                  columns: fkCols,
                  references: { table: refTable, columns: refCols },
                });
              }
            }
          }
        }
      }

      if (stmt.type === "select") {
        const from = stmt.from || [];
        const tableNameFromItem = (item) =>
          item?.expr?.type === "table"
            ? getIdentifierName(item.expr)
            : getIdentifierName(item.table) || item?.table || item?.db;

        const base = tableNameFromItem(from[0]);
        for (const item of from.slice(1)) {
          const joinTable = tableNameFromItem(item);
          const on = item.on || item.expr?.on;
          if (!on) continue;

          const extractConditions = (expr) => {
            if (!expr) return [];
            if (expr.type === "binary_expr") return [expr];
            if (expr.operator && ["AND", "OR"].includes(expr.operator))
              return [
                ...extractConditions(expr.left),
                ...extractConditions(expr.right),
              ];
            return [];
          };

          const conditions = extractConditions(on);

          conditions.forEach((cond) => {
            const leftCol = extractColumnRef(cond.left);
            const rightCol = extractColumnRef(cond.right);

            if (base && joinTable) {
              joins.push({
                left: base,
                right: joinTable,
                leftColumn: leftCol,
                rightColumn: rightCol,
              });

              ensureTable(tables, base).foreignKeys.push({
                columns: [leftCol],
                references: { table: joinTable, columns: [rightCol] },
              });
            }
          });
        }
      }
    }

    return { success: true, tables, joins };
  } catch (err) {
    console.error(" SQL Parse Error:", err);
    return { success: false, error: err.message };
  }
}
