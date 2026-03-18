export default function Loader({ size = 'md', fullScreen = false }) {
  const dims = { sm: 32, md: 48, lg: 72 };
  const d    = dims[size] || 48;
  const bw   = size === 'lg' ? 4 : 3;

  const spinner = (
    <div className="flex flex-col items-center gap-3">
      <div
        style={{
          width:  d,
          height: d,
          borderRadius: '50%',
          border: `${bw}px solid rgba(139,92,246,0.15)`,
          borderTopColor: '#7c3aed',
          borderRightColor: '#06b6d4',
          animation: 'spin 0.8s linear infinite',
          boxShadow: '0 0 20px rgba(139,92,246,0.4)'
        }}
      />
      {size === 'lg' && (
        <p className="text-sm text-gray-400 animate-pulse">Loading…</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, #0f172a, #1e1b4b, #0f172a)' }}
      >
        {spinner}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center w-full py-12">
      {spinner}
    </div>
  );
}