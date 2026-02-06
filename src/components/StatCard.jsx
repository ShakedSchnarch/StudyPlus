import React from "react";

const StatCard = ({ title, value, icon, color }) => (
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
      className={`p-4 rounded-2xl bg-${color}-50 group-hover:scale-110 transition-transform`}
    >
      {React.cloneElement(icon, { className: `w-6 h-6 text-${color}-500` })}
    </div>
  </div>
);

export default StatCard;
