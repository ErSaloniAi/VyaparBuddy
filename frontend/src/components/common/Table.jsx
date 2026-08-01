import React from 'react';
import { SkeletonTable } from './Skeleton';
import EmptyState from './EmptyState';
import './Table.css';

/**
 * Standardized Reusable Data Table Component
 */
export default function Table({
  headers = [],
  children,
  isLoading = false,
  isEmpty = false,
  emptyMessage = 'No records found.',
  className = '',
}) {
  if (isLoading) {
    return <SkeletonTable rows={5} cols={headers.length || 4} />;
  }

  return (
    <div className={`vb-table-container ${className}`}>
      <table className="vb-table">
        {headers.length > 0 && (
          <thead className="vb-table__head">
            <tr>
              {headers.map((h, i) => (
                <th
                  key={h.key || i}
                  style={{ textAlign: h.align || 'left', width: h.width }}
                  className="vb-table__th"
                >
                  {h.label || h}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody className="vb-table__body">
          {isEmpty ? (
            <tr>
              <td colSpan={headers.length || 10} className="vb-table__empty-td">
                <EmptyState title="No Data Available" description={emptyMessage} />
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}
