import { Code2, ExternalLink, RefreshCw } from 'lucide-react';

export default function LeetCodeCard({
  leetcodeUsername = '',
  stats = null,
  compact = false,
  syncing = false,
  onSync = null
}) {
  const total = stats?.totalSolved || 0;
  const easy = stats?.easySolved || 0;
  const medium = stats?.mediumSolved || 0;
  const hard = stats?.hardSolved || 0;
  const denom = Math.max(total, 1);

  return (
    <div className={`bg-white border-[3px] border-black rounded-2xl ${compact ? 'p-3.5 text-left mb-4' : 'p-5 nb-card'}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <span className="w-7 h-7 flex-shrink-0 bg-[#FFE600] border-2 border-black rounded-lg flex items-center justify-center">
            <Code2 className="w-4 h-4" strokeWidth={2.5} />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider leading-tight">LeetCode</div>
            {leetcodeUsername && (
              <a
                href={`https://leetcode.com/u/${encodeURIComponent(leetcodeUsername)}/`}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[10px] font-bold text-gray-500 hover:underline truncate inline-flex items-center gap-0.5"
              >
                {leetcodeUsername}
                <ExternalLink className="w-2.5 h-2.5" strokeWidth={2.5} />
              </a>
            )}
          </div>
        </div>

        {onSync && (
          <button
            type="button"
            disabled={syncing}
            onClick={onSync}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase bg-[#A3E635] border-2 border-black rounded-lg shadow-[2px_2px_0_0_#000] disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} strokeWidth={2.5} />
            {syncing ? 'Syncing' : 'Sync'}
          </button>
        )}
      </div>

      {/* Solved Counts */}
      <div className="grid grid-cols-4 gap-2 mb-3 text-center">
        <div className="p-2 bg-[#F4F4F0] border-2 border-black rounded-xl">
          <div className="font-mono text-base font-extrabold leading-none">{total}</div>
          <div className="font-mono text-[9px] font-bold uppercase text-gray-600 mt-0.5">Total</div>
        </div>
        <div className="p-2 bg-[#A3E635]/40 border-2 border-black rounded-xl">
          <div className="font-mono text-base font-extrabold leading-none">{easy}</div>
          <div className="font-mono text-[9px] font-bold uppercase mt-0.5">Easy</div>
        </div>
        <div className="p-2 bg-[#FFE600]/50 border-2 border-black rounded-xl">
          <div className="font-mono text-base font-extrabold leading-none">{medium}</div>
          <div className="font-mono text-[9px] font-bold uppercase mt-0.5">Med</div>
        </div>
        <div className="p-2 bg-red-200 border-2 border-black rounded-xl">
          <div className="font-mono text-base font-extrabold leading-none">{hard}</div>
          <div className="font-mono text-[9px] font-bold uppercase mt-0.5">Hard</div>
        </div>
      </div>

      {/* Stacked Breakdown Bar */}
      <div className="w-full h-3 flex bg-gray-200 border-2 border-black rounded-full overflow-hidden mb-3">
        {easy > 0 && <div className="h-full bg-[#A3E635]" style={{ width: `${(easy / denom) * 100}%` }} />}
        {medium > 0 && <div className="h-full bg-[#FFE600]" style={{ width: `${(medium / denom) * 100}%` }} />}
        {hard > 0 && <div className="h-full bg-red-500" style={{ width: `${(hard / denom) * 100}%` }} />}
      </div>

      {/* Rank & Contest Rating */}
      {(stats?.ranking > 0 || stats?.contestRating > 0) && (
        <div className="flex flex-wrap gap-2 font-mono text-[10px] font-bold text-gray-700 mb-2">
          {stats.ranking > 0 && (
            <span className="px-2 py-0.5 bg-[#F4F4F0] border border-black rounded-full">
              Rank #{stats.ranking.toLocaleString()}
            </span>
          )}
          {stats.contestRating > 0 && (
            <span className="px-2 py-0.5 bg-[#00E5FF]/50 border border-black rounded-full">
              Rating {stats.contestRating}
            </span>
          )}
        </div>
      )}

      {/* Recent Accepted Problems (Full View Only) */}
      {!compact && stats?.recentSolved?.length > 0 && (
        <div className="pt-3 mt-2 border-t-2 border-dashed border-gray-300">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-2">
            Recent Accepted
          </div>
          <div className="flex flex-col gap-1.5">
            {stats.recentSolved.map((item, i) => (
              <a
                key={`${item.titleSlug}-${i}`}
                href={`https://leetcode.com/problems/${encodeURIComponent(item.titleSlug)}/`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-bold bg-[#F4F4F0] border-2 border-black rounded-xl hover:bg-[#A3E635]/40 transition-colors"
              >
                <span className="truncate">{item.title}</span>
                <ExternalLink className="w-3 h-3 flex-shrink-0" strokeWidth={2.5} />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
