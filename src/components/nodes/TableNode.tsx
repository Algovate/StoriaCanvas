import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './TableNode.css';
import { normalizeTableData } from '@/lib/utils/tableData';

interface TableNodeProps {
  tableData?: string[][];
  onChange?: (tableData: string[][]) => void;
}
export const TableNode: React.FC<TableNodeProps> = ({ tableData, onChange }) => {
  const incomingTable = useMemo(() => normalizeTableData(tableData), [tableData]);
  const [table, setTable] = useState<string[][]>(() => incomingTable);
  const normalizedIncoming = useMemo(() => JSON.stringify(incomingTable), [incomingTable]);
  const normalizedCurrent = useMemo(() => JSON.stringify(normalizeTableData(table)), [table]);
  const emitTable = useCallback((next: string[][]) => {
    onChange?.(normalizeTableData(next));
  }, [onChange]);

  useEffect(() => {
    if (normalizedCurrent !== normalizedIncoming) {
      setTable(incomingTable);
    }
  }, [incomingTable, normalizedIncoming, normalizedCurrent]);

  const updateCell = (r: number, c: number, value: string) => {
    setTable(prev => {
      const next = prev.map(row => [...row]);
      next[r][c] = value;
      return next;
    });
  };

  const commitTable = useCallback(() => {
    emitTable(table);
  }, [emitTable, table]);

  const addRow = () => {
    const cols = Math.max(2, table[0]?.length || 2);
    const next = [...table, Array.from({ length: cols }, () => '')];
    setTable(next);
    emitTable(next);
  };

  const addCol = () => {
    const next = table.map(row => [...row, '']);
    setTable(next);
    emitTable(next);
  };

  return (
    <div className="table-node">
      <div className="table-node-head">
        <span>Table</span>
        <div className="table-node-actions">
          <button
            className="table-node-action"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              addRow();
            }}
            title="Add row"
          >
            + Row
          </button>
          <button
            className="table-node-action"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              addCol();
            }}
            title="Add column"
          >
            + Col
          </button>
        </div>
      </div>
      <div className="table-node-grid-wrap">
        <table className="table-node-grid">
          <tbody>
            {table.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={`${rIdx}-${cIdx}`}>
                    <input
                      className={`table-node-cell ${rIdx === 0 ? 'header' : ''}`}
                      value={cell}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                      onBlur={commitTable}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
