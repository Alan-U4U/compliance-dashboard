import { CalendarDays } from "lucide-react"

export function UpcomingExpirations({ records }: { records: any[] }) {
  const getDaysUntil = (dateString: string) => {
    return Math.ceil(
      (new Date(dateString).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
    )
  }

  const upcoming = records
    ?.map((record) => ({
      ...record,
      daysUntil: getDaysUntil(record.expiration_date),
    }))
    .filter((r) => r.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 5)

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col">
      {/* Restored standard margin (mb-4) */}
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-slate-900">Upcoming Expirations</h3>
        <button className="text-sm font-medium text-blue-600 hover:text-blue-800">
          View all
        </button>
      </div>

      {/* The New Inner Card with Gray Background */}
      <div className="bg-[#F8FAFC] border border-slate-100 rounded-xl p-5 relative overflow-hidden">
        
        {/* Decorative Watermark Icon (Optional, matching mockup) */}
        <div className="absolute -right-4 -bottom-4 text-slate-200/60 pointer-events-none">
          <CalendarDays className="w-32 h-32" />
        </div>

        <div className="space-y-4 relative z-10">
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">No upcoming expirations.</p>
          ) : (
            upcoming.map((record) => (
              <div
                key={record.id}
                className="flex justify-between items-center border-b border-slate-200/60 pb-4 last:border-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {record.workers?.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {record.certificate_types?.name}
                  </p>
                  <p className="text-xs font-medium text-slate-400 mt-1">
                    {new Date(record.expiration_date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                
                {/* Status Badges */}
                <div
                  className={`px-3 py-1 rounded-md text-xs font-medium shadow-sm ${
                    record.daysUntil < 0
                      ? "bg-red-50 text-red-700 border border-red-100"
                      : "bg-yellow-50 text-yellow-700 border border-yellow-100"
                  }`}
                >
                  {record.daysUntil < 0 ? "Expired" : `${record.daysUntil} days`}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}