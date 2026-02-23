import React from "react";

const COLOR_MAP = {
  indigo: { iconBg: "bg-indigo-50", iconText: "text-indigo-500" },
  amber: { iconBg: "bg-amber-50", iconText: "text-amber-500" },
  emerald: { iconBg: "bg-emerald-50", iconText: "text-emerald-500" },
  rose: { iconBg: "bg-rose-50", iconText: "text-rose-500" },
  sky: { iconBg: "bg-sky-50", iconText: "text-sky-500" },
  cyan: { iconBg: "bg-cyan-50", iconText: "text-cyan-500" },
};

const StatCard = ({ title, value, icon, color }) => {
  const palette = COLOR_MAP[color] || COLOR_MAP.indigo;
  return (
    <div className="bg-white soft-card p-6 rounded-3xl border border-slate-200 flex items-center justify-between group hover:border-indigo-300 transition-all cursor-default">
      <div>
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">
          {title}
        </p>
        <div className="flex items-baseline gap-2">
          <h4 className="text-3xl font-black text-slate-800">{value}</h4>
        </div>
      </div>
      <div
        className={`p-4 rounded-2xl ${palette.iconBg} group-hover:scale-110 transition-transform`}
      >
        {React.cloneElement(icon, { className: `w-6 h-6 ${palette.iconText}` })}
      </div>
    </div>
  );
};

export default StatCard;
