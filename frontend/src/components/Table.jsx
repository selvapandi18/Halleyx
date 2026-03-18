import Loader from './Loader';

export default function Table({
  columns      = [],
  data         = [],
  loading      = false,
  emptyMessage = 'No records found.'
}) {
  return (
    <div
      className="w-full overflow-x-auto rounded-2xl"
      style={{
        background: 'rgba(15,23,42,0.8)',
        border:     '1px solid rgba(255,255,255,0.08)',
        boxShadow:  '0 4px 24px rgba(0,0,0,0.4)'
      }}
    >
      <table className="min-w-full text-sm text-left">
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider
                  whitespace-nowrap text-gray-400"
                style={{ background: 'rgba(30,27,75,0.6)' }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="py-14">
                <Loader size="md" />
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.2)' }}
                  >
                    <span className="text-2xl">🔍</span>
                  </div>
                  <p className="text-gray-400 text-sm">{emptyMessage}</p>
                </div>
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={row._id || row.id || rowIdx}
                className="transition-colors duration-150"
                style={{
                  background:  rowIdx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)',
                  borderBottom: '1px solid rgba(255,255,255,0.04)'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = rowIdx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)'; }}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-5 py-3.5 text-gray-300 whitespace-nowrap">
                    {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}